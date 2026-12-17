<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Request;

class StaffOrderController extends Controller
{
    // Get authenticated active staff profile
    private function getStaff(Request $request)
    {
        $user = $request->user();

        if (!$user || $user->role !== 'staff') {
            return null;
        }

        $staff = $user->staff;

        if (!$staff || !$staff->is_active) {
            return null;
        }

        return $staff;
    }

    // Admin and active Staff can view orders
    private function canViewOrders(Request $request): bool
    {
        $user = $request->user();

        if (!$user) {
            return false;
        }

        if ($user->role === 'admin') {
            return true;
        }

        return $this->getStaff($request) !== null;
    }

    // Get all ready and completed orders
    public function index(Request $request)
    {
        if (!$this->canViewOrders($request)) {
            return response()->json([
                'success' => false,
                'message' => 'You are not authorized to view these orders.',
            ], 403);
        }

        $orders = Order::with([
            'items',
            'restaurantTable',
            'staff',
        ])
            ->whereIn('status', ['ready', 'completed'])
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'data' => $orders,
        ]);
    }

    // Get available ready orders
    // Admin and Staff both can view
    public function available(Request $request)
    {
        if (!$this->canViewOrders($request)) {
            return response()->json([
                'success' => false,
                'message' => 'You are not authorized to view available orders.',
            ], 403);
        }

        $orders = Order::with([
            'items',
            'restaurantTable',
        ])
            ->where('status', 'ready')
            ->whereNull('picked_up_by')
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'data' => $orders,
        ]);
    }

    // Get orders picked up by authenticated staff
    public function myOrders(Request $request, $staffId = null)
    {
        $staff = $this->getStaff($request);

        if (!$staff) {
            return response()->json([
                'success' => false,
                'message' => 'Only active staff members can view their orders.',
            ], 403);
        }

        // Never trust staffId from URL
        $orders = Order::with([
            'items',
            'restaurantTable',
            'staff',
        ])
            ->where('picked_up_by', $staff->id)
            ->where('status', 'ready')
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'data' => $orders,
        ]);
    }

    // Pickup order - Staff only
    public function pickup(Request $request, $id)
    {
        $staff = $this->getStaff($request);

        if (!$staff) {
            return response()->json([
                'success' => false,
                'message' => 'Only active staff members can pickup orders.',
            ], 403);
        }

        $order = Order::query()->getConnection()->transaction(function () use ($id, $staff) {

            $order = Order::where('id', $id)
                ->lockForUpdate()
                ->first();

            if (!$order) {
                return null;
            }

            if ($order->status !== 'ready') {
                return 'not_ready';
            }

            if ($order->picked_up_by !== null) {
                return 'already_picked';
            }

            $order->update([
                'picked_up_by' => $staff->id,
                'picked_up_at' => now(),
            ]);

            return $order->fresh([
                'items',
                'restaurantTable',
                'staff',
            ]);
        });

        if ($order === null) {
            return response()->json([
                'success' => false,
                'message' => 'Order not found!',
            ], 404);
        }

        if ($order === 'not_ready') {
            return response()->json([
                'success' => false,
                'message' => 'Only ready orders can be picked up!',
            ], 422);
        }

        if ($order === 'already_picked') {
            return response()->json([
                'success' => false,
                'message' => 'This order is already picked up!',
            ], 422);
        }

        return response()->json([
            'success' => true,
            'message' => 'Order picked up successfully!',
            'data' => $order,
        ]);
    }

   
    // Mark order as delivered - Admin + Staff
    public function deliver(Request $request, $id)
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated.',
            ], 401);
        }

        $isAdmin = $user->role === 'admin';

        // Staff must have an active staff profile
        $staff = null;

        if (!$isAdmin) {
            $staff = $this->getStaff($request);

            if (!$staff) {
                return response()->json([
                    'success' => false,
                    'message' => 'Only active staff members can deliver orders.',
                ], 403);
            }
        }

        $result = Order::query()->getConnection()->transaction(function () use ($id, $staff, $isAdmin) {

            $order = Order::where('id', $id)
                ->lockForUpdate()
                ->first();

            if (!$order) {
                return ['error' => 'not_found'];
            }

            if ($order->status !== 'ready') {
                return ['error' => 'invalid_status'];
            }

            // Staff can deliver only their own picked-up orders.
            // Admin can deliver any ready order.
            if (!$isAdmin) {

                if (!$order->picked_up_by) {
                    return ['error' => 'not_picked'];
                }

                if ((int) $order->picked_up_by !== (int) $staff->id) {
                    return ['error' => 'not_assigned'];
                }
            }

            $order->update([
                'status' => 'completed',
                'completed_at' => now(),
            ]);

            return [
                'order' => $order->fresh([
                    'items',
                    'restaurantTable',
                    'staff',
                ]),
            ];
        });

        if (isset($result['error'])) {

            $errors = [
                'not_found' => [
                    'message' => 'Order not found!',
                    'status' => 404,
                ],
                'invalid_status' => [
                    'message' => 'Order cannot be delivered!',
                    'status' => 422,
                ],
                'not_picked' => [
                    'message' => 'Please pickup the order first!',
                    'status' => 422,
                ],
                'not_assigned' => [
                    'message' => 'This order is assigned to another staff member!',
                    'status' => 403,
                ],
            ];

            $error = $errors[$result['error']];

            return response()->json([
                'success' => false,
                'message' => $error['message'],
            ], $error['status']);
        }

        return response()->json([
            'success' => true,
            'message' => 'Order delivered successfully!',
            'data' => $result['order'],
        ]);
    }

}
