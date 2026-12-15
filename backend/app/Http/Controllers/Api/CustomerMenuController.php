<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\RestaurantTable;
use App\Models\FoodCategory;
use App\Models\FoodItem;

class CustomerMenuController extends Controller
{
    public function show($token)
    {
        $table = RestaurantTable::where('qr_token', $token)
            ->where('status', true)
            ->firstOrFail();

        $categories = FoodCategory::where('status', true)
            ->with(['foodItems' => function ($query) {
                $query->where('is_available', true);
            }])
            ->get();

        return response()->json([
            'success' => true,
            'table' => $table,
            'categories' => $categories,
        ]);
    }
}
