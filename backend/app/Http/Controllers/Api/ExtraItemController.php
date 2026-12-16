<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExtraItem;
use Illuminate\Http\Request;

class ExtraItemController extends Controller
{
    // Get all extra items
    public function index()
    {
        $items = ExtraItem::latest()->get();

        return response()->json([
            'success' => true,
            'data' => $items
        ]);
    }

    // Store new extra item
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'is_available' => 'sometimes|boolean',
        ]);

        $item = ExtraItem::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Extra item created successfully.',
            'data' => $item
        ], 201);
    }

    // Show single extra item
    public function show($id)
    {
        $item = ExtraItem::findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $item
        ]);
    }

    // Update extra item
    public function update(Request $request, $id)
    {
        $item = ExtraItem::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'sometimes|required|numeric|min:0',
            'is_available' => 'sometimes|boolean',
        ]);

        $item->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Extra item updated successfully.',
            'data' => $item
        ]);
    }

    // Delete extra item
    public function destroy($id)
    {
        $item = ExtraItem::findOrFail($id);

        $item->delete();

        return response()->json([
            'success' => true,
            'message' => 'Extra item deleted successfully.'
        ]);
    }
}
