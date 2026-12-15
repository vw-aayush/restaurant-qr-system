<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Staff;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    // First Admin Registration
    public function registerAdmin(Request $request)
    {
        if (User::exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Registration is closed.',
            ], 403);
        }

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'role' => 'admin',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Admin account created successfully.',
            'user' => $user,
        ], 201);
    }

    // Admin creates Staff / Kitchen Staff
    public function registerStaff(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
            'role' => 'required|in:staff,kitchen_staff',
            'phone' => 'nullable|string|max:15|unique:staff,phone',
        ]);

        $user = DB::transaction(function () use ($data) {

            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
                'role' => $data['role'],
            ]);

            Staff::create([
                'user_id' => $user->id,
                'name' => $user->name,
                'phone' => $data['phone'] ?? null,
                'role' => $data['role'],
                'is_active' => true,
            ]);

            return $user;
        });

        return response()->json([
            'success' => true,
            'message' => 'Staff account created successfully.',
            'user' => $user->load('staff'),
        ], 201);
    }

    // Login
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $credentials['email'])->first();

        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Invalid email or password.'],
            ]);
        }

        if ($user->role !== 'admin') {
            $staff = $user->staff;

            if (!$staff || !$staff->is_active) {
                return response()->json([
                    'success' => false,
                    'message' => 'Your account is inactive. Contact Admin.',
                ], 403);
            }
        }

        $token = $user->createToken('restaurant-admin-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Login successful.',
            'token' => $token,
            'user' => $user->load('staff'),
            'redirect' => match ($user->role) {
                'admin' => '/manage/dashboard',
                'kitchen_staff' => '/manage/kitchen',
                'staff' => '/manage/staff-orders',
                default => '/manage/login',
            },
        ]);
    }

    // Logout
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'success' => true,
            'message' => 'Logout successful.',
        ]);
    }

    // Logged-in user
    public function user(Request $request)
    {
        return response()->json([
            'success' => true,
            'user' => $request->user()->load('staff'),
        ]);
    }
}
