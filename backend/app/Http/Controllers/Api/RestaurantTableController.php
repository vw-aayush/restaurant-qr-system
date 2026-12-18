<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\RestaurantTable;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use SimpleSoftwareIO\QrCode\Facades\QrCode;

class RestaurantTableController extends Controller
{
    // 1. View All Tables
    public function index()
    {
        $tables = RestaurantTable::latest()->get();

        return response()->json([
            'success' => true,
            'data' => $tables
        ]);
    }

    // 2. Add New Table
    public function store(Request $request)
    {
        $validated = $request->validate([
            'table_number' => 'required|string|max:50|unique:restaurant_tables,table_number',
            'table_name' => 'required|string|max:100',
            'status' => 'sometimes|boolean',
        ]);

        $table = RestaurantTable::create([
            'table_number' => $validated['table_number'],
            'table_name' => $validated['table_name'],
            'qr_token' => Str::random(32),
            'qr_created_at' => now(),
            'status' => $validated['status'] ?? true,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Table created successfully!',
            'data' => $table
        ], 201);
    }

    // 3. View Single Table
    public function show($id)
    {
        $table = RestaurantTable::findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $table
        ]);
    }

    // 4. Update Table
    public function update(Request $request, $id)
    {
        $table = RestaurantTable::findOrFail($id);

        $validated = $request->validate([
            'table_number' => 'sometimes|required|string|max:50|unique:restaurant_tables,table_number,' . $table->id,
            'table_name' => 'sometimes|required|string|max:100',
            'status' => 'sometimes|boolean',
        ]);

        $table->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Table updated successfully!',
            'data' => $table
        ]);
    }

    // 5. Delete Table
    public function destroy($id)
    {
        $table = RestaurantTable::findOrFail($id);

        // Order history valu table delete na thay
        if (Order::where('table_id', $table->id)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'This table has order history and cannot be deleted. Make it inactive instead.',
            ], 422);
        }

        // Order vagar na khali sessions pehla delete karo
        $table->sessions()->delete();
        $table->delete();

        return response()->json([
            'success' => true,
            'message' => 'Table deleted successfully!'
        ]);
    }

    // 6. Generate QR Code
   
public function qrCode($id)
{
    $table = RestaurantTable::findOrFail($id);

    $frontendUrl = rtrim(
        config('app.frontend_url', 'http://localhost:5173'),
        '/'
    );

    $menuUrl = $frontendUrl . '/menu/' . $table->qr_token;

    $qrCode = QrCode::format('svg')
        ->size(300)
        ->margin(2)
        ->generate($menuUrl);

    // Remove XML declaration if present
    $qrCode = preg_replace('/<\?xml.*?\?>\s*/', '', $qrCode, 1);

    return response($qrCode, 200)
        ->header('Content-Type', 'image/svg+xml; charset=UTF-8');
}


    // 7. Download QR Code
    
public function downloadQrCode($id)
{
    $table = RestaurantTable::findOrFail($id);

    $frontendUrl = rtrim(
        config('app.frontend_url', 'http://localhost:5173'),
        '/'
    );

    $menuUrl = $frontendUrl . '/menu/' . $table->qr_token;

    $qrCode = QrCode::format('svg')
        ->size(500)
        ->margin(2)
        ->generate($menuUrl);

    $qrCode = preg_replace('/<\?xml.*?\?>\s*/', '', $qrCode, 1);

    return response($qrCode, 200, [
        'Content-Type' => 'image/svg+xml; charset=UTF-8',
        'Content-Disposition' =>
            'attachment; filename="table-' . $table->table_number . '-qr.svg"',
    ]);
}

    // Navo QR token banavo (juno QR bandh thai jay)
    public function regenerateQr($id)
    {
        $table = RestaurantTable::findOrFail($id);
        $table->update([
            'qr_token' => Str::random(32),
            'qr_regenerated_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'QR code regenerated successfully!',
            'data' => $table,
        ]);
    }
}
