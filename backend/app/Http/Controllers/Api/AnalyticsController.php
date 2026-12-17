<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class AnalyticsController extends Controller
{
    public function index(Request $request)
    {
        /* ---------------------------------------------------------
         | 1. Validate Request
         --------------------------------------------------------- */

        $validated = $request->validate([
            'period' => 'nullable|in:daily,weekly,monthly',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
        ]);

        $period = $validated['period'] ?? 'daily';

        /* ---------------------------------------------------------
         | 2. Date Range
         --------------------------------------------------------- */

        // Weekly  => the whole week (Mon-Sun), every date shown.
        // Monthly => the whole month (1st to last day), every date shown.
        // Daily   => last 7 days.
        // If start_date / end_date are sent, that range is used.
        $hasStart = !empty($validated['start_date']);
        $hasEnd = !empty($validated['end_date']);

        // Default range (used when no dates are sent).
        $start = match ($period) {
            'weekly' => now()->startOfWeek(),
            'monthly' => now()->startOfMonth(),
            default => now()->subDays(6)->startOfDay(),
        };

        $end = match ($period) {
            'weekly' => now()->endOfWeek(),
            'monthly' => now()->endOfMonth(),
            default => now()->endOfDay(),
        };

        if ($hasStart && $hasEnd) {
            $start = Carbon::parse($validated['start_date'])->startOfDay();
            $end = Carbon::parse($validated['end_date'])->endOfDay();
        } elseif ($hasStart) {
            $start = Carbon::parse($validated['start_date'])->startOfDay();

            $end = match ($period) {
                'weekly' => $start->copy()->endOfWeek(),
                'monthly' => $start->copy()->endOfMonth(),
                default => now()->endOfDay(),
            };
        } elseif ($hasEnd) {
            $end = Carbon::parse($validated['end_date'])->endOfDay();

            $start = match ($period) {
                'weekly' => $end->copy()->startOfWeek(),
                'monthly' => $end->copy()->startOfMonth(),
                default => $end->copy()->subDays(6)->startOfDay(),
            };
        }

        /* ---------------------------------------------------------
         | 3. Fetch Orders
         --------------------------------------------------------- */

        $orders = Order::with('items')
            ->whereBetween('created_at', [$start, $end])
            ->orderBy('created_at')
            ->get();

        // Revenue metrics include only paid, non-cancelled orders.
        // Order counts and status charts below continue to include all orders.
        $sales = $orders
            ->where('status', '!=', 'cancelled')
            ->where('payment_status', 'paid');

        /* ---------------------------------------------------------
         | 4. Revenue Chart Grouping
         --------------------------------------------------------- */

        // Every period shows one bar per date.
        $groupedSales = $sales->groupBy(
            fn ($order) => Carbon::parse($order->created_at)->toDateString()
        );

        $revenueChart = [];

        $cursor = $start->copy()->startOfDay();

        while ($cursor->lte($end)) {

            $group = $groupedSales->get(
                $cursor->toDateString(),
                collect()
            );

            $revenueChart[] = [
                'date' => $cursor->toDateString(),
                'label' => $period === 'monthly'
                    ? $cursor->format('d')
                    : $cursor->format('d M'),
                'range' => $cursor->format('D, d M Y'),
                'revenue' => round(
                    (float) $group->sum('total_amount'),
                    2
                ),
                'orders' => $group->count(),
            ];

            $cursor->addDay();
        }

        /* ---------------------------------------------------------
         | 5. Summary Cards
         --------------------------------------------------------- */

        $totalRevenue = round(
            (float) $sales->sum('total_amount'),
            2
        );

        $summary = [
            'total_revenue' => $totalRevenue,

            'total_orders' => $orders->count(),

            'average_order_value' => round(
                (float) ($sales->avg('total_amount') ?? 0),
                2
            ),

            'completed_orders' => $orders
                ->where('status', 'completed')
                ->count(),

            'cancelled_orders' => $orders
                ->where('status', 'cancelled')
                ->count(),
        ];

        /* ---------------------------------------------------------
         | 6. Order Status
         --------------------------------------------------------- */

        $orderStatus = $orders
            ->groupBy('status')
            ->map(function ($group, $status) {
                return [
                    'status' => $status,
                    'total' => $group->count(),
                ];
            })
            ->values();

        /* ---------------------------------------------------------
         | 7. Top Selling Items
         --------------------------------------------------------- */

        $topItems = $sales
            ->flatMap(function ($order) {
                return $order->items;
            })
            ->groupBy('item_name')
            ->map(function ($group, $name) {
                return [
                    'item_name' => $name,

                    'total_quantity' => (int) $group->sum('quantity'),

                    'total_revenue' => round(
                        (float) $group->sum('subtotal'),
                        2
                    ),
                ];
            })
            ->sortByDesc('total_quantity')
            ->take(5)
            ->values();

        /* ---------------------------------------------------------
         | 8. Peak Order Hours
         |
         | Only hours with orders are displayed.
         | Highest order count appears first.
         --------------------------------------------------------- */

        $peakHours = $sales
            ->groupBy(function ($order) {
                return (int) Carbon::parse(
                    $order->created_at
                )->format('G');
            })
            ->map(function ($group, $hour) {
                return [
                    'hour' => (int) $hour,

                    'label' => Carbon::createFromTime(
                        (int) $hour
                    )->format('g A'),

                    'total_orders' => $group->count(),
                ];
            })
            ->filter(function ($item) {
                return $item['total_orders'] > 0;
            })
            ->sort(function ($a, $b) {
                // More orders first.
                // If equal, earlier hour first.
                return ($b['total_orders'] <=> $a['total_orders'])
                    ?: ($a['hour'] <=> $b['hour']);
            })
            ->values();

        /* ---------------------------------------------------------
         | 9. API Response
         --------------------------------------------------------- */

        return response()->json([
            'success' => true,

            'filters' => [
                'period' => $period,
                'start_date' => $start->toDateString(),
                'end_date' => $end->toDateString(),
            ],

            'summary' => $summary,

            'revenue_chart' => $revenueChart,

            'order_status' => $orderStatus,

            'top_items' => $topItems,

            'peak_hours' => $peakHours,
        ]);
    }
}