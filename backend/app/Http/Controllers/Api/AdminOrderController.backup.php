<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Request;

class AdminOrderController extends Controller
{
    // Get all orders
    public function index()
    {
        $orders = Order::with([
            'items',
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
        // Validate order status
        $validated = $request->validate([
            'status' => 'required|in:pending,preparing,ready,completed,cancelled'
        ]);

        // Find order
        $order = Order::findOrFail($id);

        // Update order status
        $order->status = $validated['status'];

        // Preparing timestamp
        if ($validated['status'] === 'preparing' && !$order->preparing_at) {
            $order->preparing_at = now();
        }

        // Ready timestamp
        if ($validated['status'] === 'ready' && !$order->ready_at) {
            $order->ready_at = now();
        }

        // Completed timestamp
        if ($validated['status'] === 'completed' && !$order->completed_at) {
            $order->completed_at = now();
        }

        // Save order
        $order->save();

        // Return response
        return response()->json([
            'success' => true,
            'message' => 'Order status updated successfully!',
            'data' => $order
        ]);
    }
}
