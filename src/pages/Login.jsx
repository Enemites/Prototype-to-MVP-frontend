import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { motion } from 'framer-motion';
import { ArrowRight, KeyRound, Loader2, Lock, Mail, UserRound, X } from 'lucide-react';
import apiClient from '@/api/apiClient';
import { getTranslation } from '@/components/utils/translations';
import { cn } from "@/lib/utils";
import { createPageUrl } from "@/utils";

export default function Login() {
    const [isRegister, setIsRegister] = useState(true); // Default to register for new users
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [focused, setFocused] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    // Default to English for login page
    const t = getTranslation('en');

    const validateEmail = (email) => {
        return /^\S+@\S+\.\S+$/.test(email);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Validation
        if (isRegister && !name.trim()) {
            setError(t.login.errorName);
            return;
        }

        if (!email.trim() || !validateEmail(email)) {
            setError(t.login.errorEmail);
            return;
        }

        if (!password.trim()) {
            setError(t.login.errorPassword);
            return;
        }

        setLoading(true);

        try {
            if (isRegister) {
                await apiClient.auth.register(email.trim(), password, name.trim());
            } else {
                await apiClient.auth.login(email.trim(), password);
            }

            const redirectTo = searchParams.get('redirect') || '/calibration';
            navigate(redirectTo);
        } catch (err) {
            console.error('Auth error:', err);
            const errorMsg = err.response?.data?.error || err.message || 'Authentication failed';

            if (errorMsg.includes('already registered') || errorMsg.includes('Email already')) {
                setError(t.login.errorEmailTaken);
            } else if (errorMsg.includes('Invalid email or password')) {
                setError('Invalid email or password');
            } else {
                setError(errorMsg);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen nx-page relative overflow-hidden">
            <div className="absolute inset-0 pointer-events-none nx-bg-wires opacity-[0.55]" />
            <div className="absolute inset-0 pointer-events-none nx-bg-stripes opacity-[0.14]" />
            <div className="absolute inset-0 pointer-events-none nx-bg-dots opacity-[0.18]" />

            <div className="nx-stage relative py-14 md:py-18">
                <div className="nx-asym-grid">
                    <div className="space-y-8">
                        <div className="nx-panel nx-panel-rail nx-sharp px-7 py-8 md:px-9 md:py-10">
                            <div className="nx-crosshair -top-3 -left-3" />
                            <div className="nx-crosshair -bottom-3 -right-3" />
                            <h1 className="text-4xl md:text-5xl font-black tracking-[-0.06em] leading-[0.95]">
                                {t.login.title}{" "}
                                <span className="bg-[rgba(45,255,138,0.12)] border border-[rgba(45,255,138,0.32)] px-1.5">
                                    {t.login.titleHighlight}
                                </span>
                            </h1>
                            <p className="mt-4 text-base md:text-lg nx-ink-muted max-w-sm">
                                {t.login.subtitle}
                            </p>
                        </div>
                        <div className="nx-panel-static nx-sharp px-7 py-6 md:px-9 md:py-7 flex items-center gap-4">
                            <div className="w-11 h-11 border border-white/10 bg-white/3 flex items-center justify-center nx-sharp">
                                <KeyRound className="w-5 h-5 text-ink-1" />
                            </div>
                            <p className="text-xs md:text-sm nx-mono nx-ink-faint">
                                {t.login.footer}
                            </p>
                        </div>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.18, ease: [0.9, 0.02, 0.2, 0.98] }}
                    >
                        <div className="nx-panel nx-panel-core nx-sharp px-7 py-8 md:px-10 md:py-10">
                            <div className="nx-crosshair -top-3 -right-3" />
                            <div className="nx-crosshair -bottom-3 -left-3" />
                            <button
                                type="button"
                                onClick={() => navigate(createPageUrl("Home"))}
                                className="absolute top-4 right-4 w-10 h-10 border border-white/10 bg-white/3 text-ink-2 flex items-center justify-center transition-colors duration-150 hover:text-ink-1 hover:bg-white/6 nx-sharp focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
                                aria-label="Close"
                            >
                                <X className="w-5 h-5" />
                            </button>
                            <div className="flex items-center gap-4 mb-8">
                                <div className="w-11 h-11 border border-white/10 bg-white/3 flex items-center justify-center nx-sharp">
                                    <KeyRound className="w-5 h-5 text-ink-1" />
                                </div>
                                <div className="flex-1 h-px bg-white/10" />
                            </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {isRegister && (
                            <div>
                                <label className="block text-sm font-bold text-[var(--ink)] mb-2">
                                    {t.login.nameLabel}
                                </label>
                                <div className="relative">
                                    <div className={cn(
                                        "absolute left-4 top-1/2 -translate-y-1/2 transition-transform duration-100 [transition-timing-function:screens(4,end)]",
                                        focused === 'name' ? "text-ink-1 -translate-x-0.5" : "text-ink-3"
                                    )}>
                                        <UserRound className="w-5 h-5" />
                                    </div>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        onFocus={() => setFocused('name')}
                                        onBlur={() => setFocused(null)}
                                        className="w-full pl-12 pr-4 py-4 bg-surface-1/60 border border-white/10 text-ink-1 placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-accent-secondary focus:ring-offset-2 focus:ring-offset-canvas focus:border-accent-secondary/60 transition-colors duration-150 nx-sharp"
                                        placeholder={t.login.namePlaceholder}
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-bold text-[var(--ink)] mb-2">
                                {t.login.emailLabel}
                            </label>
                            <div className="relative">
                                <div className={cn(
                                    "absolute left-4 top-1/2 -translate-y-1/2 transition-transform duration-100 [transition-timing-function:screens(4,end)]",
                                    focused === 'email' ? "text-ink-1 -translate-x-0.5" : "text-ink-3"
                                )}>
                                        <Mail className="w-5 h-5" />
                                </div>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    onFocus={() => setFocused('email')}
                                    onBlur={() => setFocused(null)}
                                    className="w-full pl-12 pr-4 py-4 bg-surface-1/60 border border-white/10 text-ink-1 placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-accent-secondary focus:ring-offset-2 focus:ring-offset-canvas focus:border-accent-secondary/60 transition-colors duration-150 nx-sharp"
                                    placeholder={t.login.emailPlaceholder}
                                    autoFocus={!isRegister}
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-[var(--ink)] mb-2">
                                {t.login.passwordLabel}
                            </label>
                            <div className="relative">
                                <div className={cn(
                                    "absolute left-4 top-1/2 -translate-y-1/2 transition-transform duration-100 [transition-timing-function:screens(4,end)]",
                                    focused === 'password' ? "text-ink-1 -translate-x-0.5" : "text-ink-3"
                                )}>
                                        <Lock className="w-5 h-5" />
                                </div>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    onFocus={() => setFocused('password')}
                                    onBlur={() => setFocused(null)}
                                    className="w-full pl-12 pr-4 py-4 bg-surface-1/60 border border-white/10 text-ink-1 placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-accent-secondary focus:ring-offset-2 focus:ring-offset-canvas focus:border-accent-secondary/60 transition-colors duration-150 nx-sharp"
                                    placeholder={t.login.passwordPlaceholder}
                                />
                            </div>
                        </div>

                        {error && (
                            <p className="text-ink-1 text-sm bg-accent-danger/10 border border-accent-danger/35 px-4 py-2 nx-sharp">{error}</p>
                        )}

                        <Button
                            type="submit"
                            variant="gradient"
                            size="xl"
                            className="w-full mt-4 h-14 text-base md:text-lg font-black tracking-[0.04em] uppercase group"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                    Loading...
                                </>
                            ) : (
                                <>
                                    {isRegister ? t.login.registerButton : t.login.loginButton}
                                    <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-150" />
                                </>
                            )}
                        </Button>
                    </form>

                    <div className="mt-8 pt-8 border-t border-[rgba(231,234,240,0.14)]">
                        <button
                            type="button"
                            onClick={() => {
                                setIsRegister(!isRegister);
                                setError('');
                            }}
                            className="w-full text-left text-sm font-semibold text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors duration-150"
                        >
                            {isRegister ? t.login.switchToLogin : t.login.switchToRegister}
                        </button>
                    </div>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
