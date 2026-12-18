<?php

namespace Database\Factories;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'role' => UserRole::ADMIN_PEMKOT->value,
            'instansi' => UserRole::ADMIN_PEMKOT->instansi(),
            'is_active' => true,
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
        ];
    }

    /**
     * Indicate that the model's email address should be unverified.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    public function withRole(UserRole $role): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => $role->value,
            'instansi' => $role->instansi(),
        ]);
    }

    public function superAdmin(): static
    {
        return $this->withRole(UserRole::SUPER_ADMIN);
    }

    public function dinasPu(): static
    {
        return $this->withRole(UserRole::DINAS_PU);
    }

    public function pdam(): static
    {
        return $this->withRole(UserRole::PDAM);
    }

    public function pln(): static
    {
        return $this->withRole(UserRole::PLN);
    }

    public function isp(): static
    {
        return $this->withRole(UserRole::ISP);
    }

    public function inactive(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_active' => false,
        ]);
    }
}
