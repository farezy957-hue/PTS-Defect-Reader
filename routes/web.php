<?php

use App\Http\Controllers\Auth\PasswordExpiredController;
use App\Http\Controllers\BudgetSwapController;
use App\Http\Controllers\MonitoringController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\RiwayatController;
use App\Http\Controllers\PurchaseOrderController;
use App\Http\Controllers\PurchaseRequestController;
use App\Http\Controllers\SubProjectController;
use App\Http\Controllers\UserController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\ImportController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ProjectBudgetTypeController;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ]);
});

Route::get('/dashboard', [MonitoringController::class, 'dashboard'])
    ->middleware(['auth', 'password.fresh', 'verified'])
    ->name('dashboard');

// Form ganti password wajib (password sudah lewat 30 hari).
Route::middleware('auth')->group(function () {
    Route::get('/password-expired', [PasswordExpiredController::class, 'show'])->name('password.expired');
    Route::post('/password-expired', [PasswordExpiredController::class, 'update'])->name('password.expired.update');
});

Route::middleware(['auth', 'password.fresh'])->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::get('/project', [ProjectController::class, 'index'])->name('project.index');
    Route::get('/pr-po', [MonitoringController::class, 'prpo'])->name('prpo.index');
    Route::get('/invoice-ses', [MonitoringController::class, 'invoice'])->name('invoice.index');
    Route::get('/lisensi', [MonitoringController::class, 'lisensi'])->name('lisensi.index');
    Route::get('/riwayat', [RiwayatController::class, 'index'])->name('riwayat.index');
    Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications.index');



    // Super Admin dan Admin: tambah / ubah / hapus project, anggaran, PR, PO, import.
    Route::middleware('role:admin,super_admin')->group(function () {
        Route::post('/project', [ProjectController::class, 'store'])->name('project.store');
        Route::patch('/project/{project}', [ProjectController::class, 'update'])->name('project.update');
        Route::delete('/project/{project}', [ProjectController::class, 'destroy'])->name('project.destroy');

        Route::post('/project/{project}/sub-project', [SubProjectController::class, 'store'])->name('subproject.store');
        Route::patch('/sub-project/{subProject}', [SubProjectController::class, 'update'])->name('subproject.update');
        Route::delete('/sub-project/{subProject}', [SubProjectController::class, 'destroy'])->name('subproject.destroy');

        Route::post('/sub-project/{subProject}/pr', [PurchaseRequestController::class, 'store'])->name('pr.store');
        Route::post('/sub-project/{subProject}/item', [PurchaseRequestController::class, 'tambahItem'])->name('pritem.store');
        Route::post('/sub-project/{subProject}/buat-pr', [PurchaseRequestController::class, 'buatPr'])->name('pr.buat');
        Route::patch('/pr/{purchaseRequest}', [PurchaseRequestController::class, 'update'])->name('pr.update');
        Route::delete('/pr/{purchaseRequest}', [PurchaseRequestController::class, 'destroy'])->name('pr.destroy');

        Route::post('/pr/{purchaseRequest}/po', [PurchaseOrderController::class, 'store'])->name('po.store');
        Route::patch('/po/{purchaseOrder}', [PurchaseOrderController::class, 'update'])->name('po.update');
        Route::delete('/po/{purchaseOrder}', [PurchaseOrderController::class, 'destroy'])->name('po.destroy');

        Route::post('/import', [ImportController::class, 'store'])->name('import.store');

        Route::post('/project/{project}/budget-type', [ProjectBudgetTypeController::class, 'store'])->name('budgettype.store');
        Route::delete('/project/{project}/budget-type/{type}', [ProjectBudgetTypeController::class, 'destroy'])
            ->whereIn('type', ['CAPEX', 'OPEX'])
            ->name('budgettype.destroy');

        Route::patch('/pr-item/{prItem}/status', [PurchaseRequestController::class, 'ubahStatusItem'])->name('pritem.status');
        Route::patch('/pr-item/{prItem}/reject', [PurchaseRequestController::class, 'rejectItem'])->name('pritem.reject');
        Route::delete('/pr-item/{prItem}', [PurchaseRequestController::class, 'hapusItem'])->name('pritem.destroy');
        Route::post('/sub-project/{subProject}/anggaran', [SubProjectController::class, 'tambahAnggaran'])->name('subproject.anggaran');
        Route::delete('/anggaran/{addition}', [SubProjectController::class, 'hapusAnggaran'])->name('subproject.anggaran.destroy');
        Route::post('/sub-project/{subProject}/swap-item', [BudgetSwapController::class, 'item'])->name('subproject.swap.item');
        Route::post('/sub-project/{subProject}/swap-project', [BudgetSwapController::class, 'project'])->name('subproject.swap.project');
    });

    // Hanya Super Admin: kelola pengguna (tambah, ubah role, reset password, hapus).
    Route::middleware('role:super_admin')->group(function () {
        Route::get('/pengguna', [UserController::class, 'index'])->name('pengguna.index');
        Route::post('/pengguna', [UserController::class, 'store'])->name('pengguna.store');
        Route::patch('/pengguna/{user}', [UserController::class, 'update'])->name('pengguna.update');
        Route::delete('/pengguna/{user}', [UserController::class, 'destroy'])->name('pengguna.destroy');
    });
});

require __DIR__.'/auth.php';