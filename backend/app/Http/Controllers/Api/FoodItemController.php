<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FoodItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;

class FoodItemController extends Controller
{
    // Add a consistent public image URL to an item.
    private function addImageUrl(FoodItem $item): FoodItem
    {
        $path = $item->image;

        if (!$path) {
            $item->image_url = null;
            return $item;
        }

        if (!preg_match('#^https?://#i', $path)) {
            $path = ltrim($path, '/');
            $path = preg_replace('#^(public/|storage/)#i', '', $path);
            $path = asset('storage/' . $path);
        }

        $item->image_url = $path;

        return $item;
    }

    // GET ALL FOOD ITEMS
    public function index()
    {
        $items = FoodItem::with('category')
            ->latest()
            ->get();

        $items->each(fn (FoodItem $item) => $this->addImageUrl($item));

        return response()->json([
            'success' => true,
            'data' => $items,
        ]);
    }

    // ADD FOOD ITEM
    public function store(Request $request)
    {
        // Keep upload diagnostics for troubleshooting.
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

        $validated = $request->validate([
            'category_id' => 'required|exists:food_categories,id',
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'is_available' => 'nullable|boolean',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
        ]);

        if ($request->hasFile('image')) {
            $file = $request->file('image');

            if (!$file->isValid()) {
                Log::error('Food image upload failed validation at PHP upload level.', [
                    'upload_error' => $file->getError(),
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Image upload failed.',
                    'upload_error' => $file->getError(),
                ], 422);
            }

            $imagePath = $file->store('food-items', 'public');

            if (!$imagePath) {
                Log::error('Unable to store food item image.');

                return response()->json([
                    'success' => false,
                    'message' => 'Unable to store image.',
                ], 500);
            }

            $validated['image'] = $imagePath;
        }

        $item = FoodItem::create($validated)->load('category');
        $this->addImageUrl($item);

        return response()->json([
            'success' => true,
            'message' => 'Food item created successfully',
            'data' => $item,
        ], 201);
    }

    // GET SINGLE FOOD ITEM
    public function show($id)
    {
        $item = FoodItem::with('category')->findOrFail($id);
        $this->addImageUrl($item);

        return response()->json([
            'success' => true,
            'data' => $item,
        ]);
    }

    // UPDATE FOOD ITEM
    public function update(Request $request, $id)
    {
        $item = FoodItem::findOrFail($id);

        // Keep upload diagnostics for troubleshooting.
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
            'image' => 'sometimes|nullable|image|mimes:jpg,jpeg,png,webp|max:5120',
            'is_available' => 'nullable|boolean',
        ]);

        if ($request->hasFile('image')) {
            $file = $request->file('image');

            if (!$file->isValid()) {
                Log::error('Food image update upload failed.', [
                    'upload_error' => $file->getError(),
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Image upload failed.',
                ], 422);
            }

            // Store the new image before deleting the old one.
            $newImage = $file->store('food-items', 'public');

            if (!$newImage) {
                Log::error('Unable to store updated food item image.');

                return response()->json([
                    'success' => false,
                    'message' => 'Unable to store image.',
                ], 500);
            }

            $validated['image'] = $newImage;
        }

        $oldImage = $item->image;
        $item->update($validated);

        if (!empty($validated['image']) && $oldImage && $oldImage !== $item->image) {
            Storage::disk('public')->delete($oldImage);
        }

        $item = $item->fresh()->load('category');
        $this->addImageUrl($item);

        return response()->json([
            'success' => true,
            'message' => 'Food item updated successfully',
            'data' => $item,
        ]);
    }

    // DELETE FOOD ITEM
    public function destroy($id)
    {
        $item = FoodItem::findOrFail($id);
        $imagePath = $item->image;

        $item->delete();

        if ($imagePath) {
            Storage::disk('public')->delete($imagePath);
        }

        return response()->json([
            'success' => true,
            'message' => 'Food item deleted successfully',
        ]);
    }
}
