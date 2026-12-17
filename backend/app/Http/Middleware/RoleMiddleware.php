<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    public function handle(
        Request $request,
        Closure $next,
        string ...$roles
    ): Response {

        $user = $request->user();

        // Check login
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated.'
            ], 401);
        }

        // Check user role.
        if (!in_array($user->role, $roles, true)) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to access this resource.'
            ], 403);
        }

        // Re-check staff activation on every protected request so a disabled
        // staff account cannot keep using an already-issued Sanctum token.
        if ($user->role !== 'admin') {
            $staff = $user->staff;

            if (!$staff || !$staff->is_active) {
                $user->currentAccessToken()?->delete();

                return response()->json([
                    'success' => false,
                    'message' => 'Your staff account is inactive. Contact Admin.',
                ], 403);
            }
        }

        return $next($request);
    }
}
