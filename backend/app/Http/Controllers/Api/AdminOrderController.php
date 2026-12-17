<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\FoodItem;
use App\Models\RestaurantTable;
use Illuminate\Support\Str;
use Illuminate\Http\Request;

class AdminOrderController extends Controller
{
    // Get all orders for Admin and Kitchen
    public function index()
    {
        $orders = Order::with([
            'items',
            'extraItems',
            'restaurantTable'
        ])->latest()->get();

        return response()->json([
            'success' => true,
            'data' => $orders
        ]);
    }

    // Get single order details
    public function show($id)
    {
        $order = Order::with([
            'items',
            'extraItems',
            'restaurantTable'
        ])->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $order
        ]);
    }

    // Update order status
    public function updateStatus(Request $request, $id)
    {
        $user = $request->user();

        $allowedStatuses = $user->role === 'admin'
            ? ['pending', 'preparing', 'ready', 'completed', 'cancelled']
            : ['preparing', 'ready'];

        $validated = $request->validate([
            'status' => 'required|in:' . implode(',', $allowedStatuses)
        ]);

        $order = Order::findOrFail($id);

        if ($order->payment_status === 'paid') {
            return response()->json([
                'success' => false,
                'message' => 'Paid orders cannot be changed.',
            ], 422);
        }

        $order->status = $validated['status'];

        if ($validated['status'] === 'preparing' && !$order->preparing_at) {
            $order->preparing_at = now();
        }

        if ($validated['status'] === 'ready' && !$order->ready_at) {
            $order->ready_at = now();
        }

        if ($validated['status'] === 'completed' && !$order->completed_at) {
            $order->completed_at = now();
        }

        $order->save();

        return response()->json([
            'success' => true,
            'message' => 'Order status updated successfully!',
            'data' => $order
        ]);
    }

    // Paid order ke bill bani gayelo order lock ganay
    private function lockedReason(Order $order): ?string
    {
        if ($order->payment_status === 'paid') {
            return 'Paid orders cannot be edited or deleted.';
        }

        if ($order->session?->bill_generated_at) {
            return 'The bill is already generated for this order.';
        }

        return null;
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'customer_name' => 'required|string|max:255',
            'customer_phone' => 'required|string|max:15',
            'table_id' => 'required|integer|exists:restaurant_tables,id',
            'items' => 'required|array|min:1',
            'items.*.food_item_id' => 'required|integer|distinct|exists:food_items,id',
            'items.*.quantity' => 'required|integer|min:1|max:100',
        ]);

        return Order::query()->getConnection()->transaction(function () use ($validated, $id) {
            $order = Order::with(['items', 'session'])->lockForUpdate()->findOrFail($id);

            if ($reason = $this->lockedReason($order)) {
                return response()->json(['success' => false, 'message' => $reason], 422);
            }

            // Table badlay to order e table na active session ma jay
            if ((int) $order->table_id !== (int) $validated['table_id']) {
                $table = RestaurantTable::lockForUpdate()->findOrFail($validated['table_id']);

                $session = $table->sessions()->where('status', 'active')->first()
                    ?? $table->sessions()->create([
                        'session_number' => 'SES-' . now()->format('YmdHis') . '-' . Str::upper(Str::random(5)),
                        'status' => 'active',
                        'started_at' => now(),
                    ]);

                if ($session->bill_generated_at) {
                    return response()->json([
                        'success' => false,
                        'message' => 'The bill is already generated for the selected table.',
                    ], 422);
                }

                $order->table_id = $table->id;
                $order->session_id = $session->id;
            }

            $oldItems = $order->items->keyBy('food_item_id');
            $foods = FoodItem::whereIn('id', array_column($validated['items'], 'food_item_id'))
                ->get()
                ->keyBy('id');

            $rows = [];

            foreach ($validated['items'] as $item) {
                $food = $foods[$item['food_item_id']];
                $old = $oldItems->get($food->id);

                if (!$old && !$food->is_available) {
                    return response()->json([
                        'success' => false,
                        'message' => $food->name . ' is unavailable.',
                    ], 422);
                }

                // Juni item no juno bhav j rahe
                $price = (float) ($old->price ?? $food->price);

                $rows[] = [
                    'food_item_id' => $food->id,
                    'item_name' => $old->item_name ?? $food->name,
                    'price' => $price,
                    'quantity' => $item['quantity'],
                    'subtotal' => $price * $item['quantity'],
                ];
            }

            $order->items()->delete();
            $order->items()->createMany($rows);

            $order->customer_name = $validated['customer_name'];
            $order->customer_phone = $validated['customer_phone'];
            $order->total_amount = array_sum(array_column($rows, 'subtotal'))
                + (float) $order->extraItems()->sum('subtotal');
            $order->save();

            return response()->json([
                'success' => true,
                'message' => 'Order updated successfully!',
                'data' => $order->load(['items', 'extraItems', 'restaurantTable']),
            ]);
        });
    }

    public function destroy($id)
    {
        $order = Order::with('session')->findOrFail($id);

        if ($reason = $this->lockedReason($order)) {
            return response()->json(['success' => false, 'message' => $reason], 422);
        }

        $order->delete();

        return response()->json([
            'success' => true,
            'message' => 'Order deleted successfully!',
        ]);
    }
}
