<?php

namespace App\Http\Controllers;

use App\Enums\PaymentMethodEnum;
use App\Models\BankTicketDetail;
use App\Models\CartItem;
use App\Models\CreditCardDetail;
use App\Models\PaymentMethod;
use App\Services\BankTicketGeneratorService;
use App\Services\PixGeneratorService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;

class PaymentMethodController extends Controller
{
    private function _store(Request $request)
    {
        $request->validate([
            'card_holder_name' => 'required|string|max:255',
            'card_number' => 'required|string|min:13|max:19',
            'expiration_month' => 'required|string|size:2',
            'expiration_year' => 'required|string|size:4',
            'brand' => 'nullable|string',
        ]);

        $lastFour = substr($request->card_number, -4);

        $paymentMethod = PaymentMethod::create([
            'user_id' => $request->user()->id,
            'type' => PaymentMethodEnum::CREDIT_CARD->value,
        ]);

        CreditCardDetail::create([
            'card_holder_name' => $request->card_holder_name,
            'card_number' => Crypt::encryptString($request->card_number),
            'expiration_month' => $request->expiration_month,
            'expiration_year' => $request->expiration_year,
            'brand' => $request->brand,
            'last_four_digits' => $lastFour,
            'payment_method_id' => $paymentMethod->id
        ]);
    }

    public function store(Request $request)
    {
        $this->_store($request);

        return redirect()->back()->with('success', 'Método de pagamento salvo com sucesso.');
    }

    public function index()
    {
        $methods = Auth::user()->paymentMethods;
        return inertia('Checkout/PaymentSelection', [
            'paymentMethods' => $methods,
        ]);
    }

    public function updateCheckoutPaymentMethod(Request $request, int $id)
    {
        $request->user()->cart->update(['payment_method_id' => $id]);
        return redirect()->route('checkout.summary')->with('toast', [
            'type' => 'success',
            'message' => 'Método de pagamento atualizado com sucesso.'
        ]);
    }

    public function generateBankTicketDetails(Request $request, BankTicketGeneratorService $bankTicketService)
    {
        try {
            DB::beginTransaction();
            $paymentMethod = PaymentMethod::create([
                'user_id' => $request->user()->id,
                'type' => PaymentMethodEnum::BANK_TICKET->value
            ]);
            $bankTicket = $bankTicketService->generate();
            BankTicketDetail::create([
                'payment_method_id' => $paymentMethod->id,
                ...$bankTicket
            ]);
            DB::commit();
            return redirect()->route('checkout.payment')->with('toast', [
                'type' => 'success',
                'message' => 'Boleto salvo com sucesso.'
            ]);
        } catch (\Throwable $th) {
            return redirect()->route('checkout.payment')->with('toast', [
                'type' => 'error',
                'message' => $th->getMessage()
            ]);
        }
    }

    public function generatePixDetails(Request $request, PixGeneratorService $pixGenerator)
    {
        try {
            DB::beginTransaction();
            $pixData = $pixGenerator->generate();

            $pix = $request->user()->paymentMethods()->create([
                'type' => PaymentMethodEnum::PIX->value,
            ]);
            $pix->pixDetails()->create($pixData);

            DB::commit();
            return redirect()->route('checkout.payment')->with('toast', [
                'type' => 'success',
                'message' => 'Pix gerado com sucesso.'
            ]);
        } catch (\Throwable $th) {
            return redirect()->route('checkout.payment')->with('toast', [
                'type' => 'error',
                'message' => $th->getMessage()
            ]);
        }
    }

    public function storeApi(Request $request)
    {
        $this->_store($request);

        return response()->json(['message' => 'Payment method saved successfully.']);
    }
}
