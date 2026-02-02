<?php

namespace App\Services;

use Carbon\Carbon;
use Illuminate\Support\Str;

class PixGeneratorService
{
    /**
     * Gera dados simulados de PIX.
     *
     * @return array
     */
    public function generate(): array
    {
        return [
            'qr_code' => $this->generateQrCode(),
            'expiration_datetime' => Carbon::now()->addHours(1),
        ];
    }

    /**
     * Simula a geração de um QR Code de pagamento PIX.
     *
     * @return string
     */
    private function generateQrCode(): string
    {
        $randomString = strtoupper(Str::random(20));
        $pixKey = Str::uuid();

        return "00020126580014BR.GOV.BCB.PIX0136{$pixKey}5204000053039865404100.005802BR5925Empresa Exemplo6009SaoPaulo62070503***6304{$randomString}";
    }
}
