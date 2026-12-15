<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FoodItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;

class FoodItemController extends Controller
{
    // =====================================
    // GET ALL FOOD ITEMS
    // =====================================

    public function index()
    {
        $items = FoodItem::with('category')
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'data' => $items
        ]);
    }

    // =====================================
    // ADD FOOD ITEM
    // =====================================

    
public function store(Request $request)
{
    // 1. Temporary upload diagnostics
    if ($request->hasFile('image')) {

        $file = $request->file('image');

        Log::info('Food image upload details', [
            'valid' => $file->isValid(),
            'mime_type' => $file->getMimeType(),
            'original_extension' => $file->getClientOriginalExtension(),
            'upload_error' => $file->getError(),
            'size' => $file->getSize(),
        ]);

    } else {

        Log::warning('Food image was not received', [
            'content_type' => $request->header('Content-Type'),
            'all_files' => array_keys($request->allFiles()),
        ]);
    }

    // 2. Validate normal fields
    $validated = $request->validate([
        'category_id' => 'required|exists:food_categories,id',
        'name' => 'required|string|max:255',
        'description' => 'nullable|string',
        'price' => 'required|numeric|min:0',
        'is_available' => 'nullable|boolean',
    ]);

    // 3. Validate and store image
    if ($request->hasFile('image')) {

        $file = $request->file('image');

        if (!$file->isValid()) {
            return response()->json([
                'success' => false,
                'message' => 'Image upload failed.',
                'upload_error' => $file->getError(),
            ], 422);
        }

        // Image validation
        $request->validate([
            'image' => 'required|image|mimes:jpg,jpeg,png,webp|max:5120',
        ]);

        // Store image
        $imagePath = $file->store('food-items', 'public');

        if (!$imagePath) {
            return response()->json([
                'success' => false,
                'message' => 'Unable to store image.',
            ], 500);
        }

        $validated['image'] = $imagePath;
    }

    // 4. Create food item
    $item = FoodItem::create($validated);

    // 5. Return response
    return response()->json([
        'success' => true,
        'message' => 'Food item created successfully',
        'data' => $item->load('category'),
    ], 201);
}


    // =====================================
    // GET SINGLE FOOD ITEM
    // =====================================

    public function show($id)
    {
        $item = FoodItem::with('category')
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $item
        ]);
    }

    // =====================================
    // UPDATE FOOD ITEM
    // =====================================

    public function update(Request $request, $id)
    {
        $item = FoodItem::findOrFail($id);

        // Temporary upload diagnostics
        if ($request->hasFile('image')) {

            $file = $request->file('image');

            Log::info('Food image update details', [
                'valid' => $file->isValid(),
                'mime_type' => $file->getMimeType(),
                'original_extension' => $file->getClientOriginalExtension(),
                'upload_error' => $file->getError(),
                'size' => $file->getSize(),
            ]);
        }

        $validated = $request->validate([
            'category_id' => 'sometimes|required|exists:food_categories,id',
            'name' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'sometimes|required|numeric|min:0',
            'image' => 'image|mimes:jpg,jpeg,png,webp|max:5120',
            'is_available' => 'nullable|boolean',
        ]);

        // Upload new image if selected
        if ($request->hasFile('image')) {

            $file = $request->file('image');

            if (!$file->isValid()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Image upload failed.',
                ], 422);
            }

            // Store new image first
            $newImage = $file->store(
                'food-items',
                'public'
            );

            // Delete old image after successful storage
            if ($newImage && $item->image) {
                Storage::disk('public')->delete($item->image);
            }

            $validated['image'] = $newImage;
        }

        // Update food item
        $item->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Food item updated successfully',
            'data' => $item->fresh()->load('category')
        ]);
    }

    // =====================================
    // DELETE FOOD ITEM
    // =====================================

    public function destroy($id)
    {
        $item = FoodItem::findOrFail($id);

        if ($item->image) {
            Storage::disk('public')->delete($item->image);
        }

        $item->delete();

        return response()->json([
            'success' => true,
            'message' => 'Food item deleted successfully'
        ]);
    }
}
