import { useState } from 'react';
import { ArrowRight, Check, Eye, EyeOff, MoveUpRight } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Brand from '../components/Brand.jsx';
import Field from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiMessage } from '../services/api.js';

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  if (user) return <Navigate to="/dashboard" replace />;
  const set = (key) => (event) => setValues({ ...values, [key]: event.target.value });
  const submit = async (event) => {
    event.preventDefault(); setErrors({});
    const nextErrors = {};
    if (isSignup && values.name.trim().length < 2) nextErrors.name = 'Enter at least 2 characters';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) nextErrors.email = 'Enter a valid email address';
    if (isSignup && values.password.length < 8) nextErrors.password = 'Use at least 8 characters';
    if (!values.password) nextErrors.password = 'Enter your password';
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return; }
    setBusy(true);
    try { if (isSignup) await signUp(values); else await signIn({ email: values.email, password: values.password }); toast.success(isSignup ? 'Your workspace is ready' : 'Welcome back'); navigate(location.state?.from?.pathname || '/dashboard', { replace: true }); }
    catch (error) { toast.error(apiMessage(error)); if (error.response?.data?.errors) setErrors(Object.fromEntries(Object.entries(error.response.data.errors).map(([key, value]) => [key, value[0]]))); }
    finally { setBusy(false); }
  };
  return <main className="auth-shell">
    <section className="auth-panel"><div className="auth-form-wrap"><div className="mb-12"><Brand /></div><div className="mb-8"><p className="eyebrow">{isSignup ? 'A better way to build' : 'Good to see you again'}</p><h1 className="auth-heading">{isSignup ? 'Make space for\ngreat work.' : 'Welcome back\nto your work.'}</h1><p className="mt-3 max-w-sm text-[15px] leading-6 text-[#7c8981]">{isSignup ? 'Create a workspace where projects and people move forward together.' : 'Your team’s next great thing is just a sign in away.'}</p></div>
      <form onSubmit={submit} className="space-y-5" noValidate>{isSignup && <Field label="Your name" placeholder="Alex Morgan" autoComplete="name" value={values.name} onChange={set('name')} error={errors.name} />}<Field label="Email address" type="email" placeholder="you@company.com" autoComplete="email" value={values.email} onChange={set('email')} error={errors.email} /><label className="block"><span className="mb-2 block text-[13px] font-semibold text-ink">Password</span><span className="relative block"><input className={`field pr-12 ${errors.password ? 'field-error' : ''}`} type={showPassword ? 'text' : 'password'} placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'} autoComplete={isSignup ? 'new-password' : 'current-password'} value={values.password} onChange={set('password')} /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#929c95]" aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>{errors.password && <span className="mt-1.5 block text-xs text-red-600">{errors.password}</span>}</label>
      <button disabled={busy} className="primary-button mt-2 w-full">{busy ? <span className="loader loader-light" /> : <>{isSignup ? 'Create your account' : 'Sign in'}<ArrowRight size={17} /></>}</button></form>
      <p className="mt-7 text-center text-sm text-[#7c8981]">{isSignup ? 'Already have an account?' : 'New to DevTrack?'} <Link className="font-semibold text-forest hover:underline" to={isSignup ? '/login' : '/register'}>{isSignup ? 'Sign in' : 'Create an account'}</Link></p>
      <p className="mt-10 text-center text-xs text-[#a0aaa3]">By continuing, you agree to use DevTrack responsibly with your team.</p></div></section>
    <aside className="auth-art"><div className="auth-art-inner"><div className="flex items-center justify-between"><Brand /><span className="rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-medium text-white/70">Made for teams in motion</span></div><div className="art-copy"><div className="mb-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-[#a9d7be]"><span className="h-1.5 w-1.5 rounded-full bg-[#9cdbb5]" /> A calmer way to collaborate</div><h2>Less chasing.<br />More <span>making.</span></h2><p>Bring your projects into focus and give your team a clear path from plan to done.</p><div className="art-checks"><div><Check size={15} /> A shared home for every project</div><div><Check size={15} /> The right people, in the loop</div><div><Check size={15} /> Momentum you can actually see</div></div></div><div className="art-card"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-ink">Product launch</span><MoveUpRight size={15} className="text-forest" /></div><div className="mt-4 flex -space-x-2"><i className="mini-person bg-[#d8c8ae]">A</i><i className="mini-person bg-[#b9d5c4]">M</i><i className="mini-person bg-[#d8c6cc]">J</i><span className="ml-3 self-center text-[11px] text-[#7f8b83]">Team in sync</span></div><div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#e8ece8]"><div className="h-full w-[68%] rounded-full bg-[#418267]" /></div><div className="mt-2 flex justify-between text-[10px] text-[#859088]"><span>Project momentum</span><span>68%</span></div></div><div className="text-[11px] text-white/40">Your work, moving forward. <a href="#top" className="ml-2 text-white/60">Explore <MoveUpRight className="inline" size={12} /></a></div></div></aside>
  </main>;
}
