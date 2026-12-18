<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\RestaurantTable;
use App\Models\FoodCategory;
use App\Models\ExtraItem;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CustomerMenuController extends Controller
{
    public function showByToken(Request $request)
    {
        $data = $request->validate(['token' => 'required|string|max:64']);

        return $this->show($data['token']);
    }

    public function show($token)
    {
        // Find active restaurant table
        $table = RestaurantTable::where('qr_token', $token)
            ->where('status', true)
            ->firstOrFail();

        // Get existing active session or create a new one
        $session = RestaurantTable::query()->getConnection()->transaction(function () use ($table) {

            // Lock table row to prevent duplicate active sessions
            $lockedTable = RestaurantTable::where('id', $table->id)
                ->lockForUpdate()
                ->firstOrFail();

            $activeSession = $lockedTable->sessions()
                ->where('status', 'active')
                ->first();

            if ($activeSession) {
                return $activeSession;
            }

            return $lockedTable->sessions()->create([
                'session_number' => 'SES-' . now()->format('YmdHis') . '-' . Str::upper(Str::random(5)),
                'status' => 'active',
                'started_at' => now(),
            ]);
        });

        // Get active categories with available food items
        $categories = FoodCategory::where('status', true)
            ->with(['foodItems' => function ($query) {
                $query->where('is_available', true);
            }])
            ->get();

        // Get available extra items
        $extraItems = ExtraItem::where('is_available', true)
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'table' => $table,
            'session' => $session,
            'categories' => $categories,
            'extra_items' => $extraItems,
        ]);
    }
}
