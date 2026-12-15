<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Request;

class AdminOrderController extends Controller
{
    // Get all orders for Admin and Kitchen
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
        $user = $request->user();

        // Admin can update all allowed statuses.
        // Kitchen Staff can only update preparing and ready.
        $allowedStatuses = $user->role === 'admin'
            ? ['pending', 'preparing', 'ready', 'cancelled']
            : ['preparing', 'ready'];

        $validated = $request->validate([
            'status' => 'required|in:' . implode(',', $allowedStatuses)
        ]);

        $order = Order::findOrFail($id);

        $order->status = $validated['status'];

        if ($validated['status'] === 'preparing' && !$order->preparing_at) {
            $order->preparing_at = now();
        }

        if ($validated['status'] === 'ready' && !$order->ready_at) {
            $order->ready_at = now();
        }

        $order->save();

        return response()->json([
            'success' => true,
            'message' => 'Order status updated successfully!',
            'data' => $order
        ]);
    }
}
