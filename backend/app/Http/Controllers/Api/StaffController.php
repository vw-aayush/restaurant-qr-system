<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Staff;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StaffController extends Controller
{
    // Get all staff members
    public function index()
    {
        $staff = Staff::withCount('orders')
            ->latest('id')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $staff,
        ]);
    }

    // Add new staff
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',

            'phone' => [
                'nullable',
                'digits:10',
                'unique:staff,phone',
            ],

            'role' => [
                'required',
                Rule::in(['staff', 'kitchen_staff']),
            ],

            'is_active' => 'required|boolean',
        ]);

        $staff = Staff::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Staff added successfully.',
            'data' => $staff,
        ], 201);
    }

    // Get single staff member
    public function show($id)
    {
        $staff = Staff::withCount('orders')
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $staff,
        ]);
    }

    // Update staff
    public function update(Request $request, $id)
    {
        $staff = Staff::findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:255',

            'phone' => [
                'nullable',
                'digits:10',
                Rule::unique('staff', 'phone')->ignore($staff->id),
            ],

            'role' => [
                'required',
                Rule::in(['staff', 'kitchen_staff']),
            ],

            'is_active' => 'required|boolean',
        ]);

        $staff->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Staff updated successfully.',
            'data' => $staff->fresh()->loadCount('orders'),
        ]);
    }

    // Delete staff
    public function destroy($id)
    {
        $staff = Staff::findOrFail($id);

        $staff->delete();

        return response()->json([
            'success' => true,
            'message' => 'Staff deleted successfully.',
        ]);
    }
}
