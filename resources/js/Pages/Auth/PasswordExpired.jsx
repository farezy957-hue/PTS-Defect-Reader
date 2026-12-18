import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';

const POLA = {
    backgroundImage: 'radial-gradient(rgba(15,37,71,0.07) 1px, transparent 1px)',
    backgroundSize: '22px 22px',
};
const GRID = {
    backgroundImage:
        'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(135deg, #0b1d3a, #17335f)',
    backgroundSize: '40px 40px, 40px 40px, 100% 100%',
};

function Brand({ ukuran = 'sm' }) {
    const md = ukuran === 'md';
    return (
        <div className={'flex items-center ' + (md ? 'gap-3.5' : 'gap-3')}>
            <div className={'flex-none rounded-xl bg-white shadow-lg ' + (md ? 'p-2' : 'p-1.5')}>
                <img src="/images/logo-ptsi.png" alt="PTSI" className={md ? 'h-11 w-auto' : 'h-9 w-auto'} />
            </div>
            <div className={'w-px bg-white/35 ' + (md ? 'h-10' : 'h-8')} />
            <div>
                <div className={'font-bold leading-none tracking-tight text-white ' + (md ? 'text-[26px]' : 'text-[22px]')}>
                    DIGI<span className="italic">Track</span>
                </div>
                {md && <div className="mt-1.5 text-[11px] text-[#9fb2d1]">PT Prima Transportasi Servis Indonesia</div>}
            </div>
        </div>
    );
}

function Kolom({ label, error, sandi, ...props }) {
    const [lihat, setLihat] = useState(false);
    return (
        <div className="mb-4">
            <label className="mb-1.5 block text-[13px] font-medium text-[#16202e]">{label}</label>
            <div className="relative">
                <input
                    {...props}
                    type={sandi && lihat ? 'text' : sandi ? 'password' : 'text'}
                    className={
                        'block w-full rounded-lg border border-[#d5dce7] bg-white py-3 pl-3.5 text-sm text-[#16202e] placeholder:text-[#9aa5b5] focus:border-[#2f9bd8] focus:ring-[3px] focus:ring-[#2f9bd8]/20 disabled:bg-[#f4f6fa] disabled:text-[#7b8798] ' +
                        (sandi ? 'pr-20' : 'pr-3.5')
                    }
                />
                {sandi && (
                    <button
                        type="button"
                        onClick={() => setLihat(!lihat)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md bg-[#eef1f6] px-2.5 py-1 text-xs font-medium text-[#4a5668] hover:bg-[#e2e7ef]"
                    >
                        {lihat ? 'Hide' : 'Show'}
                    </button>
                )}
            </div>
            {error && <p className="mt-1.5 text-sm text-[#c62828]">{error}</p>}
        </div>
    );
}

export default function PasswordExpired({ username }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('password.expired.update'), {
            onError: () => reset('current_password', 'password', 'password_confirmation'),
        });
    };

    return (
        <>
            <Head title="Change Password" />
            <div className="min-h-screen bg-[#f7f9fc]">
                <div className="relative w-full overflow-hidden md:h-screen md:min-h-[620px]" style={POLA}>
                    {/* Mobile header */}
                    <div className="bg-[#0f2547] px-6 py-5 md:hidden">
                        <Brand />
                    </div>

                    {/* Form (kanan, seperti halaman login) */}
                    <div className="px-7 py-8 md:absolute md:right-0 md:top-0 md:flex md:h-full md:w-1/2 md:items-center md:justify-center">
                        <form onSubmit={submit} className="mx-auto w-full max-w-[400px]">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7a8798]">Action required</p>
                            <h1 className="mt-2 text-[34px] font-extrabold leading-tight tracking-tight text-[#0f2547]">Change Password.</h1>
                            <p className="mb-6 mt-1.5 rounded-lg bg-[#fef3c7] px-3.5 py-2.5 text-sm font-medium text-[#92400e]">
                                Your password has expired. Please update it to continue.
                            </p>

                            <Kolom label="User Name" value={username} disabled readOnly />
                            <Kolom
                                label="Old Password"
                                sandi
                                placeholder="Enter your old password"
                                value={data.current_password}
                                onChange={(e) => setData('current_password', e.target.value)}
                                error={errors.current_password}
                                autoComplete="current-password"
                                autoFocus
                            />
                            <Kolom
                                label="New Password"
                                sandi
                                placeholder="Enter your new password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                error={errors.password}
                                autoComplete="new-password"
                            />
                            <Kolom
                                label="Confirm Password"
                                sandi
                                placeholder="Re-enter your new password"
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                error={errors.password_confirmation}
                                autoComplete="new-password"
                            />

                            <div className="mt-6 flex gap-3">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="flex flex-1 items-center justify-center rounded-lg bg-[#0f2547] py-3.5 text-sm font-semibold text-white transition hover:bg-[#1b3a6b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f9bd8] focus-visible:ring-offset-2 disabled:opacity-60"
                                >
                                    {processing ? 'Saving…' : 'Save'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => router.post(route('logout'))}
                                    className="rounded-lg border border-[#d5dce7] bg-white px-6 py-3.5 text-sm font-semibold text-[#4a5668] hover:bg-[#f4f6fa]"
                                >
                                    Logout
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Panel biru (kiri, sama seperti halaman login) */}
                    <div
                        className="absolute inset-y-0 left-0 z-20 hidden w-1/2 overflow-hidden text-white md:block"
                        style={{ ...GRID, borderRadius: '0 90px 90px 0' }}
                    >
                        <span className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-[#2f9bd8]/15" />
                        <div className="relative z-10 flex h-full flex-col px-12 py-7">
                            <Brand ukuran="md" />
                            <div className="relative flex min-h-0 flex-1 items-center justify-center">
                                <img
                                    src="/images/digitrack-hub.svg"
                                    alt=""
                                    className="pointer-events-none absolute left-1/2 top-1/2 w-[calc(100%+6rem)] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-40"
                                />
                                <h2
                                    className="relative whitespace-nowrap text-center font-bold leading-[1.15] tracking-tight [text-shadow:0_2px_18px_rgba(11,29,58,0.85)]"
                                    style={{ fontSize: 'clamp(16px, 2.2vw, 42px)' }}
                                >
                                    Monitoring <span className="text-[#ff3b30]">Goods</span> in one system.
                                </h2>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}