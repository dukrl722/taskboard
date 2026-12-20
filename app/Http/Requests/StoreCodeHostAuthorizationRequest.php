<?php

declare(strict_types = 1);

namespace App\Http\Requests;

use App\Enums\CodeHost;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCodeHostAuthorizationRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'code_host' => ['required', Rule::enum(CodeHost::class)->only(array_filter(CodeHost::cases(), fn(CodeHost $codeHost): bool => $codeHost->isConfigured()))],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'code_host.enum' => __('This code host isn’t set up on this server yet.'),
        ];
    }
}
