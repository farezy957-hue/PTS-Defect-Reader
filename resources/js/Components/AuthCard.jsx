import { rupiah } from '@/lib/format';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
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

function Field({ label, kanan, error, aksi, ...props }) {
    return (
        <div className="mb-4">
            <div className="mb-1.5 flex items-center justify-between">
                <label className="text-[13px] font-medium text-[#16202e]">{label}</label>
                {kanan}
            </div>
            <div className="relative">
                <input
                    {...props}
                    className={
                        'block w-full rounded-lg border border-[#d5dce7] bg-white py-3 pl-3.5 text-sm text-[#16202e] placeholder:text-[#9aa5b5] focus:border-[#2f9bd8] focus:ring-[3px] focus:ring-[#2f9bd8]/20 ' +
                        (aksi ? 'pr-20' : 'pr-3.5')
                    }
                />
                {aksi}
            </div>
            {error && <p className="mt-1.5 text-sm text-[#c62828]">{error}</p>}
        </div>
    );
}

function Sandi(props) {
    const [lihat, setLihat] = useState(false);
    return (
        <Field
            {...props}
            type={lihat ? 'text' : 'password'}
            aksi={
                <button
                    type="button"
                    onClick={() => setLihat(!lihat)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md bg-[#eef1f6] px-2.5 py-1 text-xs font-medium text-[#4a5668] hover:bg-[#e2e7ef]"
                >
                    {lihat ? 'Hide' : 'Show'}
                </button>
            }
        />
    );
}

function Catatan() {
    return (
        <div className="mt-5 flex gap-3 rounded-lg border border-[#e2e7ef] bg-white/70 p-3.5 text-[12.5px] leading-snug text-[#5f6b7c]">
            <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 flex-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
            </svg>
            <p>This system is restricted to authorized PTSI personnel. All activity is logged and monitored under company IT policy.</p>
        </div>
    );
}

const tombol =
    'flex w-full items-center justify-center gap-2 rounded-lg bg-[#0f2547] py-3.5 text-sm font-semibold text-white transition hover:bg-[#1b3a6b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2f9bd8] focus-visible:ring-offset-2 disabled:opacity-60';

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

function KartuSisa({ ringkasan }) {
    const sisa = ringkasan?.sisa ?? 0;
    const persenSisa = Math.max(0, Math.min(100, ringkasan?.persen_sisa ?? 0));
    const st =
        persenSisa <= 10
            ? { label: 'critical', kelas: 'bg-[#fee4e2] text-[#b42318]' }
            : persenSisa <= 25
              ? { label: 'warning', kelas: 'bg-[#fef3c7] text-[#92400e]' }
              : { label: 'healthy', kelas: 'bg-[#e6f6ec] text-[#0b7a43]' };
    return (
        <div className="w-[290px] max-w-full flex-none rounded-xl bg-white p-3.5 text-left text-[#16202e] shadow-2xl shadow-black/25">
            <div className="flex items-center justify-between text-[13px] text-[#5f6b7c]">
                <span>Remaining budget</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.kelas}`}>{st.label}</span>
            </div>
            <div className="mb-2 mt-0.5 text-xl font-semibold text-[#0f2547]">{rupiah(sisa)}</div>
            <div className="h-[7px] overflow-hidden rounded-full bg-[#e9eef6]">
                <div className="h-full rounded-full bg-[#1f5fbf]" style={{ width: persenSisa + '%' }} />
            </div>
        </div>
    );
}

export default function AuthCard({ initial = 'login', status, canResetPassword, ringkasan }) {
    const [mode, setMode] = useState(initial);
    const [cover, setCover] = useState(false);
    const [busy, setBusy] = useState(false);
    const [switched, setSwitched] = useState(false);
    const pageErrors = usePage().props.errors || {};

    const login = useForm({ email: '', password: '', remember: false });
    const register = useForm({ name: '', email: '', password: '', password_confirmation: '' });

    const pe = (m) => (!switched && initial === m ? pageErrors : {});
    const le = (k) => login.errors[k] || pe('login')[k];
    const re = (k) => register.errors[k] || pe('register')[k];

    const go = (next) => {
        if (busy || next === mode) return;
        login.clearErrors();
        register.clearErrors();
        setSwitched(true);
        const url = route(next === 'login' ? 'login' : 'register');
        const ganti = () => {
            setMode(next);
            window.history.replaceState(window.history.state, '', url);
        };
        if (!window.matchMedia('(min-width: 768px)').matches) return ganti();
        setBusy(true);
        setCover(true);
        setTimeout(ganti, 600);
        setTimeout(() => setCover(false), 680);
        setTimeout(() => setBusy(false), 1300);
    };

    const kirimLogin = (e) => {
        e.preventDefault();
        login.post(route('login'), { onFinish: () => login.reset('password') });
    };
    const kirimDaftar = (e) => {
        e.preventDefault();
        register.post(route('register'), {
            onFinish: () => register.reset('password', 'password_confirmation'),
        });
    };

    const isLogin = mode === 'login';
    const sisi = 'px-7 py-8 md:absolute md:top-0 md:h-full md:w-1/2 md:items-center md:justify-center ';
    const aktif = 'block md:flex';
    const mati = 'hidden md:flex md:invisible';
    const eyebrow = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7a8798]';
    const judul = 'mt-2 text-[34px] font-extrabold leading-tight tracking-tight text-[#0f2547]';

    return (
        <>
            <Head title={isLogin ? 'Sign in' : 'Sign up'} />
            <div className="min-h-screen bg-[#f7f9fc]">
                <div className="relative w-full overflow-hidden md:h-screen md:min-h-[620px]" style={POLA}>
                    {/* Mobile header */}
                    <div className="bg-[#0f2547] px-6 py-5 md:hidden">
                        <Brand />
                    </div>

                    {/* Sign in form */}
                    <div className={sisi + 'md:right-0 ' + (isLogin ? aktif : mati)}>
                        <form onSubmit={kirimLogin} className="mx-auto w-full max-w-[400px]">
                            <p className={eyebrow}>Sign in to continue</p>
                            <h1 className={judul}>Welcome Back.</h1>
                            <p className="mb-7 mt-1.5 text-sm text-[#5f6b7c]">Use your PTSI corporate account to access DIGITrack.</p>
                            {status && (
                                <div className="mb-4 rounded-lg bg-[#e6f6ec] px-3.5 py-2.5 text-sm font-medium text-[#0b7a43]">{status}</div>
                            )}
                            <Field label="Email" type="email" placeholder="name@company.com" autoComplete="username" value={login.data.email} onChange={(e) => login.setData('email', e.target.value)} error={le('email')} />
                            <Sandi
                                label="Password"
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                value={login.data.password}
                                onChange={(e) => login.setData('password', e.target.value)}
                                error={le('password')}
                                kanan={
                                    canResetPassword !== false && (
                                        <Link href={route('password.request')} className="text-[13px] font-semibold text-[#0f2547] hover:underline">Forgot password?</Link>
                                    )
                                }
                            />
                            <label className="mb-5 flex items-center gap-2 text-sm text-[#5f6b7c]">
                                <input type="checkbox" checked={login.data.remember} onChange={(e) => login.setData('remember', e.target.checked)} className="rounded border-[#cfd7e3] text-[#0f2547] focus:ring-[#2f9bd8]" />
                                Keep me signed in on this device
                            </label>
                            <button type="submit" disabled={login.processing} className={tombol}>
                                {login.processing ? 'Signing in…' : <>Sign in <span aria-hidden>→</span></>}
                            </button>
                            <p className="mt-4 text-center text-sm text-[#5f6b7c]">
                                Need an account? Ask your Super Admin.
                            </p>
                            <Catatan />
                        </form>
                    </div>

                    {/* Sign up form */}
                    <div className={sisi + 'md:left-0 ' + (!isLogin ? aktif : mati)}>
                        <form onSubmit={kirimDaftar} className="mx-auto w-full max-w-[400px]">
                            <p className={eyebrow}>Create a new account</p>
                            <h1 className={judul}>Create account.</h1>
                            <p className="mb-6 mt-1.5 text-sm text-[#5f6b7c]">Fill in the details below to create your DIGITrack account.</p>
                            <Field label="Full name" placeholder="Your full name" autoComplete="name" value={register.data.name} onChange={(e) => register.setData('name', e.target.value)} error={re('name')} />
                            <Field label="Email" type="email" placeholder="name@company.com" autoComplete="username" value={register.data.email} onChange={(e) => register.setData('email', e.target.value)} error={re('email')} />
                            <Sandi label="Password" placeholder="At least 8 characters" autoComplete="new-password" value={register.data.password} onChange={(e) => register.setData('password', e.target.value)} error={re('password')} />
                            <Sandi label="Confirm password" placeholder="Re-enter your password" autoComplete="new-password" value={register.data.password_confirmation} onChange={(e) => register.setData('password_confirmation', e.target.value)} error={re('password_confirmation')} />
                            <button type="submit" disabled={register.processing} className={tombol + ' mt-1'}>
                                {register.processing ? 'Creating account…' : <>Sign up <span aria-hidden>→</span></>}
                            </button>
                            <p className="mt-4 text-center text-sm text-[#5f6b7c]">
                                Already have an account?{' '}
                                <button type="button" onClick={() => go('login')} className="font-semibold text-[#0f2547] underline-offset-4 hover:underline">Sign in</button>
                            </p>
                        </form>
                    </div>

                    {/* Sliding navy panel (desktop) */}
                    <div
                        className="absolute inset-y-0 z-20 hidden overflow-hidden text-white transition-[left,width,border-radius] duration-[600ms] ease-in-out md:block"
                        style={{
                            ...GRID,
                            left: cover || isLogin ? '0%' : '50%',
                            width: cover ? '100%' : '50%',
                            borderRadius: cover ? '0px' : isLogin ? '0 90px 90px 0' : '90px 0 0 90px',
                        }}
                    >
                        <span className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-[#2f9bd8]/15" />
                        <div
                            className="relative z-10 flex h-full flex-col px-12 py-7 transition-opacity duration-300"
                            style={{ opacity: cover ? 0 : 1, transitionDelay: cover ? '0ms' : '350ms' }}
                        >
                            {/* Logo: left on Sign in, right on Sign up */}
                                                    <Brand ukuran="md" />
                            {/* Center: transparent image + one-line headline */}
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