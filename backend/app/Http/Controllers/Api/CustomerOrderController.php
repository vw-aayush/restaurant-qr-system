<?php

namespace App\Http\Controllers\Api;


use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderExtraItem;
use App\Models\RestaurantTable;
use App\Models\FoodItem;
use App\Models\ExtraItem;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CustomerOrderController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'table_token' => 'required|string|exists:restaurant_tables,qr_token',
            'customer_name' => 'required|string|max:255',
            'customer_phone' => 'required|string|max:15',

            'items' => 'required|array|min:1',
            'items.*.food_item_id' => [
                'required',
                'integer',
                'distinct',
                'exists:food_items,id',
            ],
            'items.*.quantity' => 'required|integer|min:1|max:50',

            'extra_items' => 'nullable|array',
            'extra_items.*.extra_item_id' => [
                'required',
                'integer',
                'distinct',
                'exists:extra_items,id',
            ],
            'extra_items.*.quantity' => 'required|integer|min:1|max:50',

            'special_instructions' => 'nullable|string|max:1000',
        ]);

        // Check active table
        $table = RestaurantTable::where(
            'qr_token',
            $validated['table_token']
        )->where('status', true)->first();

        if (!$table) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid or inactive table QR code.',
            ], 422);
        }

        // Get available food items
        $foodIds = collect($validated['items'])
            ->pluck('food_item_id');

        $foodItems = FoodItem::whereIn('id', $foodIds)
            ->where('is_available', true)
            ->get()
            ->keyBy('id');

        if ($foodItems->count() !== $foodIds->count()) {
            return response()->json([
                'success' => false,
                'message' => 'One or more food items are unavailable.',
            ], 422);
        }

        // Get available extra items
        $requestedExtras = $validated['extra_items'] ?? [];

        $extraIds = collect($requestedExtras)
            ->pluck('extra_item_id');

        $extraItems = ExtraItem::whereIn('id', $extraIds)
            ->where('is_available', true)
            ->get()
            ->keyBy('id');

        if ($extraItems->count() !== $extraIds->count()) {
            return response()->json([
                'success' => false,
                'message' => 'One or more extra items are unavailable.',
            ], 422);
        }

        $order = Order::query()->getConnection()->transaction(function () use (
            $validated,
            $foodItems,
            $extraItems,
            $requestedExtras
        ) {
            // Lock table to prevent duplicate active sessions
            $lockedTable = RestaurantTable::where(
                'qr_token',
                $validated['table_token']
            )
                ->where('status', true)
                ->lockForUpdate()
                ->firstOrFail();

            // Find existing active session
            $session = $lockedTable->sessions()
                ->where('status', 'active')
                ->first();

            // Create new session only if no active session exists
            if (!$session) {
                $session = $lockedTable->sessions()->create([
                    'session_number' => 'SES-' .
                        now()->format('YmdHis') . '-' .
                        Str::upper(Str::random(5)),
                    'status' => 'active',
                    'started_at' => now(),
                ]);
            }

            // Bill pehla bani gayu hoy ane navo order aave to juno bill khoto thay;
            // etle bill reset thay ane admin navo bill generate kare
            if ($session->bill_generated_at) {
                $session->forceFill([
                    'bill_generated_at' => null,
                    'bill_generated_by' => null,
                ])->save();
            }

            // Calculate total using database prices
            $total = 0;

            foreach ($validated['items'] as $requestedItem) {
                $food = $foodItems->get(
                    $requestedItem['food_item_id']
                );

                $total += (float) $food->price
                    * $requestedItem['quantity'];
            }

            foreach ($requestedExtras as $requestedExtra) {
                $extra = $extraItems->get(
                    $requestedExtra['extra_item_id']
                );

                $total += (float) $extra->price
                    * $requestedExtra['quantity'];
            }

            // Create order linked to active session
            $order = Order::create([
                'table_id' => $lockedTable->id,
                'session_id' => $session->id,
                'customer_name' => $validated['customer_name'],
                'customer_phone' => $validated['customer_phone'],
                'total_amount' => $total,
                'status' => 'pending',
                'special_instructions' =>
                    $validated['special_instructions'] ?? null,
            ]);

            // Save food items
            foreach ($validated['items'] as $requestedItem) {
                $food = $foodItems->get(
                    $requestedItem['food_item_id']
                );

                $quantity = $requestedItem['quantity'];
                $price = (float) $food->price;

                OrderItem::create([
                    'order_id' => $order->id,
                    'food_item_id' => $food->id,
                    'item_name' => $food->name,
                    'price' => $price,
                    'quantity' => $quantity,
                    'subtotal' => $price * $quantity,
                ]);
            }

            // Save extra items
            foreach ($requestedExtras as $requestedExtra) {
                $extra = $extraItems->get(
                    $requestedExtra['extra_item_id']
                );

                $quantity = $requestedExtra['quantity'];
                $price = (float) $extra->price;

                OrderExtraItem::create([
                    'order_id' => $order->id,
                    'extra_item_id' => $extra->id,
                    'item_name' => $extra->name,
                    'price' => $price,
                    'quantity' => $quantity,
                    'subtotal' => $price * $quantity,
                ]);
            }

            return $order;
        });

        return response()->json([
            'success' => true,
            'message' => 'Order placed successfully!',
            'data' => $order->makeVisible('tracking_token')->load([
                'items',
                'extraItems',
                'restaurantTable',
                'session',
            ]),
        ], 201);
    }

    public function show($trackingToken)
    {
        $order = Order::with([
            'items',
            'extraItems',
            'restaurantTable',
            'session',
        ])->where('tracking_token', $trackingToken)->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $order,
        ]);
    }
}
