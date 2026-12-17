<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Staff;
use App\Models\User;
use App\Models\Payment;
use App\Models\RestaurantTableSession;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StaffController extends Controller
{
    // Get all staff members with their linked login account.
    public function index()
    {
        $staff = Staff::with(['user:id,name,email,role'])
            ->withCount('orders')
            ->latest('id')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $staff,
        ]);
    }

    // Add a staff profile and its login account together.
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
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

        $staff = Staff::query()->getConnection()->transaction(function () use ($validated) {
            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => $validated['password'],
                'role' => $validated['role'],
            ]);

            return Staff::create([
                'user_id' => $user->id,
                'name' => $validated['name'],
                'phone' => $validated['phone'] ?? null,
                'role' => $validated['role'],
                'is_active' => $validated['is_active'],
            ])->load('user:id,name,email,role');
        });

        return response()->json([
            'success' => true,
            'message' => 'Staff added successfully.',
            'data' => $staff,
        ], 201);
    }

    // Get single staff member.
    public function show($id)
    {
        $staff = Staff::with(['user:id,name,email,role'])
            ->withCount('orders')
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $staff,
        ]);
    }

    // Update staff profile and linked login account.
    public function update(Request $request, $id)
    {
        $staff = Staff::with('user')->findOrFail($id);

        $emailRules = ['required', 'email', 'max:255'];
        $emailRules[] = Rule::unique('users', 'email')->ignore($staff->user_id);

        $passwordRules = $staff->user
            ? ['nullable', 'string', 'min:8', 'confirmed']
            : ['required', 'string', 'min:8', 'confirmed'];

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => $emailRules,
            'password' => $passwordRules,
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

        $staff = Staff::query()->getConnection()->transaction(function () use ($staff, $validated) {
            if ($staff->user) {
                $userData = [
                    'name' => $validated['name'],
                    'email' => $validated['email'],
                    'role' => $validated['role'],
                ];

                if (!empty($validated['password'])) {
                    $userData['password'] = $validated['password'];
                }

                $staff->user->update($userData);
                $user = $staff->user;
            } else {
                $user = User::create([
                    'name' => $validated['name'],
                    'email' => $validated['email'],
                    'password' => $validated['password'],
                    'role' => $validated['role'],
                ]);

                $staff->user_id = $user->id;
            }

            $staff->update([
                'user_id' => $user->id,
                'name' => $validated['name'],
                'phone' => $validated['phone'] ?? null,
                'role' => $validated['role'],
                'is_active' => $validated['is_active'],
            ]);

            if (!$validated['is_active']) {
                $user->tokens()->delete();
            }

            return $staff->fresh()->load('user:id,name,email,role');
        });

        return response()->json([
            'success' => true,
            'message' => 'Staff updated successfully.',
            'data' => $staff->loadCount('orders'),
        ]);
    }

    // Delete staff profile and its linked login account.
    public function destroy($id)
    {
        $staff = Staff::with('user')->findOrFail($id);

        // Payment history ma vaprayelo staff delete na thay (foreign key)
        if ($staff->user_id && (
            Payment::where('received_by', $staff->user_id)->exists() ||
            RestaurantTableSession::where('bill_generated_by', $staff->user_id)->exists()
        )) {
            return response()->json([
                'success' => false,
                'message' => 'This staff member has payment records and cannot be deleted. Set the account to Inactive instead.',
            ], 422);
        }

        Staff::query()->getConnection()->transaction(function () use ($staff) {
            if ($staff->user) {
                $staff->user->tokens()->delete();
                $staff->user->delete();
            }

            $staff->delete();
        });

        return response()->json([
            'success' => true,
            'message' => 'Staff deleted successfully.',
        ]);
    }
}
