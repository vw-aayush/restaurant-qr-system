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

        $end = !empty($validated['end_date'])
            ? Carbon::parse($validated['end_date'])->endOfDay()
            : now()->endOfDay();

        if (!empty($validated['start_date'])) {
            $start = Carbon::parse($validated['start_date'])->startOfDay();
        } else {
            $start = match ($period) {
                'weekly' => $end->copy()
                    ->subWeeks(7)
                    ->startOfWeek(),

                'monthly' => $end->copy()
                    ->subMonthsNoOverflow(11)
                    ->startOfMonth(),

                default => $end->copy()
                    ->subDays(6)
                    ->startOfDay(),
            };
        }

        /* ---------------------------------------------------------
         | 3. Fetch Orders
         --------------------------------------------------------- */

        $orders = Order::with('items')
            ->whereBetween('created_at', [$start, $end])
            ->orderBy('created_at')
            ->get();

        // Cancelled orders excluded from sales calculations.
        $sales = $orders->where('status', '!=', 'cancelled');

        /* ---------------------------------------------------------
         | 4. Revenue Chart Grouping
         --------------------------------------------------------- */

        $bucketKey = function ($date) use ($period) {
            $date = Carbon::parse($date);

            return match ($period) {
                'weekly' => $date->copy()
                    ->startOfWeek()
                    ->toDateString(),

                'monthly' => $date->copy()
                    ->startOfMonth()
                    ->toDateString(),

                default => $date->toDateString(),
            };
        };

        $groupedSales = $sales->groupBy(
            fn ($order) => $bucketKey($order->created_at)
        );

        $revenueChart = [];

        $cursor = match ($period) {
            'weekly' => $start->copy()->startOfWeek(),
            'monthly' => $start->copy()->startOfMonth(),
            default => $start->copy()->startOfDay(),
        };

        while ($cursor->lte($end)) {

            $bucketStart = $cursor->copy();

            $bucketEnd = match ($period) {
                'weekly' => $cursor->copy()->endOfWeek(),
                'monthly' => $cursor->copy()->endOfMonth(),
                default => $cursor->copy()->endOfDay(),
            };

            $from = $bucketStart->lt($start)
                ? $start->copy()
                : $bucketStart->copy();

            $to = $bucketEnd->gt($end)
                ? $end->copy()
                : $bucketEnd->copy();

            $group = $groupedSales->get(
                $bucketStart->toDateString(),
                collect()
            );

            [$label, $range] = match ($period) {

                'weekly' => [
                    $from->format('d M'),
                    $from->format('d M') . ' - ' . $to->format('d M Y'),
                ],

                'monthly' => [
                    $bucketStart->format('M y'),
                    $bucketStart->format('F Y'),
                ],

                default => [
                    $bucketStart->format('d M'),
                    $bucketStart->format('D, d M Y'),
                ],
            };

            $revenueChart[] = [
                'date' => $bucketStart->toDateString(),
                'label' => $label,
                'range' => $range,
                'revenue' => round(
                    (float) $group->sum('total_amount'),
                    2
                ),
                'orders' => $group->count(),
            ];

            if ($period === 'weekly') {
                $cursor->addWeek();
            } elseif ($period === 'monthly') {
                $cursor->addMonthNoOverflow();
            } else {
                $cursor->addDay();
            }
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
