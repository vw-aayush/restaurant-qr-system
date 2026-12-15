<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function index()
    {
        return response()->json([
            'success' => true,
            'data' => Order::with('restaurantTable')->latest('id')->get(),
        ]);
    }

    public function update(Request $request, $id)
    {
        $data = $request->validate([
            'payment_method' => 'required|string|max:30',
            'payment_status' => 'required|in:pending,paid,failed,refunded',
            'transaction_id' => 'nullable|string|max:255',
        ]);

        $order = Order::findOrFail($id);
        $data['paid_at'] = $data['payment_status'] === 'paid' ? ($order->paid_at ?? now()) : null;
        $order->update($data);

        return response()->json(['success' => true, 'data' => $order]);
    }
}
