<?php

namespace App\Http\Controllers;

use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ImportController extends Controller
{
    private const TIPE = [
        '1170' => 'Material (1170)',
        '1171' => 'Direct (1171)',
        '1172' => 'Asset (1172)',
        '1174' => 'Service (1174)',
    ];

    public function store(Request $request)
    {
        $data = $request->validate([
            'rows' => ['required', 'array', 'min:1', 'max:2000'],
            'rows.*.pn' => ['required', 'string', 'max:255'],
            'rows.*.t' => ['required', 'in:CAPEX,OPEX'],
            'rows.*.kind' => ['required', 'in:IO,Aset'],
            'rows.*.code' => ['required', 'string', 'max:100'],
            'rows.*.cx' => ['nullable', 'string', 'max:100'],
            'rows.*.cc' => ['nullable', 'string', 'max:100'],
            'rows.*.nom' => ['nullable', 'numeric', 'min:0'],
            'rows.*.sk' => ['nullable', 'in:Lisensi,Garansi'],
            'rows.*.se' => ['nullable', 'date'],
            'rows.*.pr' => ['required', 'string', 'max:100'],
            'rows.*.prd' => ['nullable', 'string', 'max:255'],
            'rows.*.po' => ['nullable', 'string', 'max:100'],
            'rows.*.n' => ['required', 'string', 'max:255'],
            'rows.*.sow' => ['nullable', 'string', 'max:255'],
            'rows.*.buyer' => ['nullable', 'string', 'max:255'],
            'rows.*.h' => ['nullable', 'numeric', 'min:0'],
            'rows.*.a' => ['nullable', 'numeric', 'min:0'],
            'rows.*.gr' => ['boolean'],
            'rows.*.inv' => ['boolean'],
            'rows.*.ses' => ['nullable', 'string', 'max:255'],
            'rows.*.k' => ['nullable', 'in:Lisensi,Garansi'],
            'rows.*.e' => ['nullable', 'date'],
        ]);

        $ditambah = 0;
        $dilewati = 0;

        DB::transaction(function () use ($request, $data, &$ditambah, &$dilewati) {
            foreach ($data['rows'] as $i => $r) {
                $tipe = self::TIPE[substr($r['pr'], 0, 4)] ?? null;

                if (! $tipe) {
                    throw ValidationException::withMessages([
                        'rows' => 'Baris '.($i + 2).": nomor PR {$r['pr']} harus diawali 1170, 1171, 1172, atau 1174.",
                    ]);
                }

                $project = Project::where('name', trim($r['pn']))->first()
                    ?? Project::create(['name' => trim($r['pn']), 'type' => $r['t'], 'created_by' => $request->user()?->name]);
                       $project->budgetTypes()->firstOrCreate(['type' => $r['t']]);

                $sub = $project->subProjects()
                    ->where('kind', $r['kind'])
                    ->where('code', trim($r['code']))
                    ->first();

                if (! $sub) {
                    $sub = $project->subProjects()->create([
                        'kind' => $r['kind'],
                        'budget_type' => $r['t'],
                        'code' => trim($r['code']),
                        'capex_no' => ($r['cx'] ?? null) ?: null,
                        'cost_center' => ($r['cc'] ?? null) ?: null,
                        'budget' => $r['nom'] ?? 0,
                        'warranty_kind' => ! empty($r['se']) ? (($r['sk'] ?? null) ?: 'Garansi') : null,
                        'warranty_end' => ($r['se'] ?? null) ?: null,
                        'created_by' => $request->user()?->name,
                    ]);
                }

                $pr = $sub->purchaseRequests()->where('no', trim($r['pr']))->first();

                if (! $pr) {
                    $pr = $sub->purchaseRequests()->create([
                        'no' => trim($r['pr']),
                        'type' => $tipe,
                        'sow' => ($r['sow'] ?? null) ?: null,
                        'description' => ($r['prd'] ?? null) ?: null,
                    ]);
                } else {
                    if (empty($pr->sow) && ! empty($r['sow'])) {
                        $pr->sow = $r['sow'];
                    }
                    if (empty($pr->description) && ! empty($r['prd'])) {
                        $pr->description = $r['prd'];
                    }
                    $pr->save();
                }

                $noPo = ($r['po'] ?? null) ?: '-';

                $sudahAda = $pr->purchaseOrders()
                    ->where('po_no', $noPo)
                    ->whereHas('items', fn ($q) => $q->where('description', $r['n']))
                    ->exists();

                if ($noPo !== '-' && $sudahAda) {
                    $dilewati++;
                    continue;
                }

                $harga = (float) ($r['h'] ?? 0) ?: (float) ($r['a'] ?? 0);

                $item = $pr->items()->create([
                    'status' => 'APPROVED',
                    'description' => $r['n'],
                    'qty' => 1,
                    'uom' => 'EA',
                    'price' => $harga,
                    'currency' => 'IDR',
                ]);

                $rules = $pr->docRules();
                $ses = trim((string) ($r['ses'] ?? ''));
                $sesTanggal = preg_match('/^\d{4}-\d{2}-\d{2}$/', $ses) ? $ses : null;

                $po = $pr->purchaseOrders()->create([
                    'po_no' => $noPo,
                    'buyer' => ($r['buyer'] ?? null) ?: null,
                    'currency' => 'IDR',
                    'actual_amount' => $r['a'] ?? 0,
                    'validity_kind' => ! empty($r['e']) ? (($r['k'] ?? null) ?: 'Lisensi') : null,
                    'validity_end' => ($r['e'] ?? null) ?: null,
                    'gr' => $rules['gr'] && ! empty($r['gr']),
                    'invoice' => $rules['inv'] && ! empty($r['inv']),
                    'ses' => $rules['ses'] && $ses !== '',
                    'ses_date' => $rules['ses'] ? $sesTanggal : null,
                ]);

                $po->items()->sync([$item->id]);
                $ditambah++;
            }
        });

        return back()->with('import', [
            'ditambah' => $ditambah,
            'dilewati' => $dilewati,
        ]);
    }
}