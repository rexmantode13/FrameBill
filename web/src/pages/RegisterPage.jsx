import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (data) => {
    setServerError('');
    try {
      await registerUser(data);
      navigate('/dashboard');
    } catch (err) {
      setServerError(err.response?.data?.detail || 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#050505] text-white">
      <div className="w-full max-w-sm bg-[#111111] border border-white/10 rounded-2xl p-8 shadow-2xl">
        <div className="mb-6">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-[#A1A1AA] uppercase tracking-wider hover:text-white">
            <span className="w-5 h-5 rounded bg-gradient-to-br from-white via-neutral-200 to-neutral-400 text-black flex items-center justify-center text-[10px] font-bold">F</span>
            FrameBill
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-white mt-2">Create your FrameBill account</h1>
          <p className="text-sm text-[#A1A1AA] mt-1">Start invoicing clients in under a minute.</p>
        </div>

        {serverError && (
          <div className="mb-4 p-3 text-xs border border-red-500/30 bg-red-500/10 text-red-300 rounded-lg">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-xs font-medium text-[#A1A1AA] mb-1">
              Full name
            </label>
            <input
              id="name"
              type="text"
              className="w-full px-3 py-2.5 text-sm border border-white/10 rounded-lg bg-[#0B0B0B] text-white focus:outline-none focus:border-white/40"
              {...register('name', {
                required: 'Name is required',
                minLength: { value: 2, message: 'At least 2 characters' },
              })}
            />
            {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="email" className="block text-xs font-medium text-[#A1A1AA] mb-1">
              Email
            </label>
            <input
              id="email"
              type="email"
              className="w-full px-3 py-2.5 text-sm border border-white/10 rounded-lg bg-[#0B0B0B] text-white focus:outline-none focus:border-white/40"
              {...register('email', { required: 'Email is required' })}
            />
            {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-[#A1A1AA] mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="w-full px-3 py-2.5 text-sm border border-white/10 rounded-lg bg-[#0B0B0B] text-white focus:outline-none focus:border-white/40"
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 8, message: 'At least 8 characters' },
              })}
            />
            {errors.password && (
              <p className="text-xs text-red-400 mt-1">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 text-sm font-medium bg-white text-black rounded-lg hover:bg-neutral-200 transition disabled:opacity-50"
          >
            {isSubmitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="text-sm text-[#A1A1AA] mt-6 text-center">
          Already have an account?{' '}
          <Link to="/login" className="text-white font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
