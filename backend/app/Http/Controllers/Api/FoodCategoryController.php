<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FoodCategory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class FoodCategoryController extends Controller
{
    // Build a public URL for both newly stored and legacy relative image paths.
    private function imageUrl(?string $path): ?string
    {
        if (!$path) {
            return null;
        }

        if (preg_match('#^https?://#i', $path)) {
            return $path;
        }

        $path = ltrim($path, '/');
        $path = preg_replace('#^(public/|storage/)#i', '', $path);

        return asset('storage/' . $path);
    }

    // Get all categories with public image URLs.
    public function index()
    {
        $categories = FoodCategory::latest()->get();

        $categories->each(function (FoodCategory $category) {
            $category->image_url = $this->imageUrl($category->image);
        });

        return response()->json([
            'success' => true,
            'data' => $categories,
        ]);
    }

    // Add category.
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'status' => 'sometimes|boolean',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
        ]);

        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('categories', 'public');

            if (!$imagePath) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unable to store category image.',
                ], 500);
            }

            $validated['image'] = $imagePath;
        }

        $category = FoodCategory::create($validated);
        $category->image_url = $this->imageUrl($category->image);

        return response()->json([
            'success' => true,
            'message' => 'Category created successfully.',
            'data' => $category,
        ], 201);
    }

    // Get single category.
    public function show($id)
    {
        $category = FoodCategory::findOrFail($id);
        $category->image_url = $this->imageUrl($category->image);

        return response()->json([
            'success' => true,
            'data' => $category,
        ]);
    }

    // Update category.
    public function update(Request $request, $id)
    {
        $category = FoodCategory::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'status' => 'sometimes|boolean',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
        ]);

        $oldImage = $category->image;

        if ($request->hasFile('image')) {
            $newImage = $request->file('image')->store('categories', 'public');

            if (!$newImage) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unable to store category image.',
                ], 500);
            }

            $validated['image'] = $newImage;
        }

        $category->update($validated);
        $category->refresh();

        if (!empty($validated['image']) && $oldImage && $oldImage !== $category->image) {
            Storage::disk('public')->delete($oldImage);
        }

        $category->image_url = $this->imageUrl($category->image);

        return response()->json([
            'success' => true,
            'message' => 'Category updated successfully.',
            'data' => $category,
        ]);
    }

    // Delete category and its stored image.
    public function destroy($id)
    {
        $category = FoodCategory::findOrFail($id);

        $imagePath = $category->image;
        $foodItemImages = $category->foodItems()
            ->whereNotNull('image')
            ->pluck('image');

        // Preserve the existing database cascade delete behavior.
        $category->delete();

        if ($imagePath) {
            Storage::disk('public')->delete($imagePath);
        }

        foreach ($foodItemImages as $foodItemImage) {
            Storage::disk('public')->delete($foodItemImage);
        }

        return response()->json([
            'success' => true,
            'message' => 'Category deleted successfully.',
        ]);
    }
}
