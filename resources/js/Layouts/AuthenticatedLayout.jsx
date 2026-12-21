import NotificationBell from '@/Components/NotificationBell';
import PasswordBanner from '@/Components/PasswordBanner';
import { minta, setQuery, useQuery } from '@/lib/search';
import { LABEL_ROLE, useIzin } from '@/lib/izin';
import { cn } from '@/lib/utils';
import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

/**
 * Menu sidebar.
 * - Item biasa : { label, name, match, d }
 * - Item grup  : { label, d, children: [ {label, name, match, d?}, ... ] }
 *   (grup bisa dibuka/ditutup dengan panah, seperti di PTSI DMS)
 */
const MENU = [
    { label: 'Dashboard', name: 'dashboard', match: 'dashboard', d: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z' },
    { label: 'Project & Budget', name: 'project.index', match: 'project.*', d: 'M3 7h18v13H3zM8 7V4h8v3' },
    { label: 'PR & PO', name: 'prpo.index', match: 'prpo.*', d: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' },
    { label: 'Invoice & SES', name: 'invoice.index', match: 'invoice.*', d: 'M4 4h16v16H4zM4 9h16M9 9v11' },
    { label: 'License & Warranty', name: 'lisensi.index', match: 'lisensi.*', d: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2' },
    { label: 'Riwayat', name: 'riwayat.index', match: 'riwayat.*', d: 'M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8M3 3v5h5M12 7v5l3 2' },
];

const MENU_PENGGUNA = { label: 'Pengguna', name: 'pengguna.index', match: 'pengguna.*', d: 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8' };

const STORAGE_KEY = 'sidebar-collapsed';

function Icon({ d, className = 'h-[17px] w-[17px]' }) {
    return (
        <svg viewBox="0 0 24 24" className={cn('flex-none', className)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={d} />
        </svg>
    );
}

const ICON_CHEVRON = 'M6 9l6 6 6-6';
const ICON_PANEL = 'M3 4h18v16H3zM9 4v16';
const ICON_CLOSE = 'M6 6l12 12M18 6L6 18';
const ICON_MENU = 'M4 6h16M4 12h16M4 18h16';

function itemClass(aktif) {
    return cn(
        'flex min-h-[42px] w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3 text-left text-sm font-medium transition-colors',
        aktif ? 'bg-[#eef1f6] font-semibold text-[#0f2547]' : 'text-[#4a5668] hover:bg-[#f4f6fa] hover:text-[#0f2547]',
    );
}

function NavItem({ item, collapsed, onNavigate }) {
    const aktif = route().current(item.match);
    return (
        <Link
            href={route(item.name)}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={cn(itemClass(aktif), collapsed && 'md:justify-center md:px-0')}
        >
            {item.d && <Icon d={item.d} />}
            <span className={cn('truncate', collapsed && 'md:hidden')}>{item.label}</span>
        </Link>
    );
}

function NavGroup({ item, collapsed, onNavigate, onExpand }) {
    const adaAktif = item.children.some((c) => route().current(c.match));
    const [open, setOpen] = useState(adaAktif);

    const klik = () => {
        // saat sidebar diciutkan, klik grup = buka sidebar dulu
        if (collapsed && window.matchMedia('(min-width: 768px)').matches) {
            onExpand();
            setOpen(true);
        } else {
            setOpen(!open);
        }
    };

    return (
        <div>
            <button
                type="button"
                onClick={klik}
                title={collapsed ? item.label : undefined}
                className={cn(itemClass(adaAktif && !open), collapsed && 'md:justify-center md:px-0')}
            >
                {item.d && <Icon d={item.d} />}
                <span className={cn('flex-1 truncate', collapsed && 'md:hidden')}>{item.label}</span>
                <Icon d={ICON_CHEVRON} className={cn('h-4 w-4 transition-transform', open && 'rotate-180', collapsed && 'md:hidden')} />
            </button>

            {open && (
                <div className={cn('mt-1 ml-4 flex flex-col gap-1 border-l border-[#e2e7ef] pl-2', collapsed && 'md:hidden')}>
                    {item.children.map((c) => (
                        <NavItem key={c.name} item={c} collapsed={false} onNavigate={onNavigate} />
                    ))}
                </div>
            )}
        </div>
    );
}

function UserMenu({ user, collapsed }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    // tutup popup kalau klik di luar / tekan Esc
    useEffect(() => {
        const luar = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
        const esc = (e) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('mousedown', luar);
        document.addEventListener('keydown', esc);
        return () => {
            document.removeEventListener('mousedown', luar);
            document.removeEventListener('keydown', esc);
        };
    }, []);

    return (
        <div ref={ref} className="relative mt-4 border-t border-[#e2e7ef] pt-3 md:mt-auto">
            {open && (
                <div className="absolute bottom-full left-0 z-50 mb-2 w-full min-w-[190px] overflow-hidden rounded-xl border border-[#e2e7ef] bg-white py-1 shadow-lg">
                    <Link
                        href={route('profile.edit')}
                        className="block px-4 py-2.5 text-sm text-[#16202e] hover:bg-[#f4f6fa]"
                    >
                        Lihat profil
                    </Link>
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="block w-full px-4 py-2.5 text-left text-sm text-[#16202e] hover:bg-[#f4f6fa]"
                    >
                        Keluar
                    </Link>
                </div>
            )}

            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-haspopup="menu"
                aria-expanded={open}
                className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg p-2 text-left transition-colors hover:bg-[#f4f6fa]',
                    open && 'bg-[#f4f6fa]',
                    collapsed && 'md:justify-center md:px-0',
                )}
            >
                <div className="grid h-8 w-8 flex-none place-items-center rounded-full bg-[#e8261f] text-[13px] font-semibold text-white">
                    {user.name.slice(0, 2).toUpperCase()}
                </div>
                <div className={cn('min-w-0 flex-1 text-[#16202e]', collapsed && 'md:hidden')}>
                    <div className="truncate text-sm font-semibold leading-tight">{user.name}</div>
                    <div className="truncate text-xs text-[#5f6b7c]">{LABEL_ROLE[user.role] ?? user.email}</div>
                </div>
                <Icon d={ICON_CHEVRON} className={cn('h-4 w-4 text-[#5f6b7c] transition-transform', !open && 'rotate-180', collapsed && 'md:hidden')} />
            </button>
        </div>
    );
}

export default function AuthenticatedLayout({ title, header, children }) {
    const user = usePage().props.auth.user;
    const { pengguna } = useIzin();
    const q = useQuery();
    const inputRef = useRef(null);

    // sidebar diciutkan (desktop) – diingat di localStorage
    const [collapsed, setCollapsed] = useState(() => {
        try {
            return localStorage.getItem(STORAGE_KEY) === '1';
        } catch {
            return false;
        }
    });
    // sidebar terbuka (mobile)
    const [mobileOpen, setMobileOpen] = useState(false);

    const ubahCollapsed = (val) => {
        setCollapsed(val);
        try {
            localStorage.setItem(STORAGE_KEY, val ? '1' : '0');
        } catch {
            /* abaikan */
        }
    };

    useEffect(() => {
        if (minta.fokus && inputRef.current) {
            minta.fokus = false;
            inputRef.current.focus();
            const n = inputRef.current.value.length;
            inputRef.current.setSelectionRange(n, n);
        }
    }, []);

    const cari = (e) => {
        setQuery(e.target.value);
        if (e.target.value && route().current('dashboard')) {
            minta.fokus = true;
            router.visit(route('project.index'));
        }
    };

    const tutupMobile = () => setMobileOpen(false);

    return (
        <div className="flex min-h-screen bg-[#f4f6fa] text-sm text-ink">
            {/* backdrop mobile */}
            {mobileOpen && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={tutupMobile} />}

            <aside
                className={cn(
                    'fixed inset-y-0 left-0 z-40 flex w-[264px] flex-none flex-col border-r border-[#e2e7ef] bg-white p-3.5 transition-all duration-200',
                    'md:sticky md:top-0 md:h-screen md:translate-x-0 md:py-6',
                    mobileOpen ? 'translate-x-0' : '-translate-x-full',
                    collapsed ? 'md:w-[76px]' : 'md:w-[264px]',
                )}
            >
                {/* header: logo | garis | 2 baris teks | tombol collapse */}
                <div className={cn('mb-5 flex items-center gap-2.5 md:mb-7', collapsed && 'md:flex-col md:gap-3')}>
                    <img src="/images/logo-ptsi.png" alt="PTSI" className={cn('h-10 w-auto flex-none', collapsed && 'md:h-8')} />
                    <div className={cn('h-10 w-px flex-none bg-[#d5dce7]', collapsed && 'md:hidden')} />
                    <div className={cn('min-w-0 flex-1', collapsed && 'md:hidden')}>
                        <div className="truncate whitespace-nowrap text-[15px] font-bold leading-tight text-[#0f2547]">Digital Tracker</div>
                        <div className="mt-0.5 truncate whitespace-nowrap text-xs leading-snug text-[#5f6b7c]">Find Your Order!</div>
                    </div>

                    <button
                        type="button"
                        onClick={() => ubahCollapsed(!collapsed)}
                        title={collapsed ? 'Buka sidebar' : 'Ciutkan sidebar'}
                        aria-label={collapsed ? 'Buka sidebar' : 'Ciutkan sidebar'}
                        className="hidden h-7 w-7 flex-none place-items-center rounded-lg border border-[#e2e7ef] text-[#4a5668] hover:bg-[#f4f6fa] md:grid"
                    >
                        <Icon d={ICON_PANEL} className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={tutupMobile}
                        aria-label="Tutup menu"
                        className="grid h-7 w-7 flex-none place-items-center rounded-lg border border-[#e2e7ef] text-[#4a5668] md:hidden"
                    >
                        <Icon d={ICON_CLOSE} className="h-4 w-4" />
                    </button>
                </div>

                {/* menu */}
                <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
                    {(pengguna ? [...MENU, MENU_PENGGUNA] : MENU).map((m) =>
                        m.children ? (
                            <NavGroup
                                key={m.label}
                                item={m}
                                collapsed={collapsed}
                                onNavigate={tutupMobile}
                                onExpand={() => ubahCollapsed(false)}
                            />
                        ) : (
                            <NavItem key={m.name} item={m} collapsed={collapsed} onNavigate={tutupMobile} />
                        ),
                    )}
                </nav>

                {/* user di bawah, klik -> Lihat profil / Keluar */}
                <UserMenu user={user} collapsed={collapsed} />
            </aside>

            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e7ef] bg-white px-4 py-3.5 md:px-8">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            aria-label="Buka menu"
                            className="grid h-9 w-9 place-items-center rounded-lg border border-[#e2e7ef] text-[#4a5668] md:hidden"
                        >
                            <Icon d={ICON_MENU} className="h-4 w-4" />
                        </button>
                        <h1 className="text-[19px] font-semibold text-[#0f2547]">{title}</h1>
                    </div>
                    <div className="flex items-center gap-3">
                        <input
                            ref={inputRef}
                            type="search"
                            value={q}
                            onChange={cari}
                            placeholder="Cari nomor PR, PO, SOW, CAPEX, IO…"
                            className="w-[340px] max-w-full rounded-lg border border-[#e2e7ef] bg-[#f4f6fa] px-3.5 py-2 text-sm placeholder:text-[#9aa5b5] focus:border-[#2f9bd8] focus:bg-white focus:ring-[3px] focus:ring-[#2f9bd8]/20"
                        />
                        <NotificationBell />
                    </div>
                </div>

                <div className="p-4 md:px-8 md:py-7">
                    <PasswordBanner />
                    {header}
                    <main>{children}</main>
                </div>
            </div>
        </div>
    );
}