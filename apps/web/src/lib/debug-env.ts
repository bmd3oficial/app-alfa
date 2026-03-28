// Debug file to check environment variables
export const debugEnvironment = () => {
  if (typeof window !== 'undefined') {
    console.log('=== ENVIRONMENT DEBUG ===');
    console.log('NEXT_PUBLIC_BACKEND_URL:', process.env.NEXT_PUBLIC_BACKEND_URL);
    console.log('NODE_ENV:', process.env.NODE_ENV);
    console.log('Current URL:', window.location.href);
    console.log('All env vars:', Object.keys(process.env).filter(key => key.startsWith('NEXT_PUBLIC_')));
    console.log('========================');
  }
};

// Also log on server side
if (typeof window === 'undefined') {
  console.log('=== SERVER ENVIRONMENT DEBUG ===');
  console.log('NEXT_PUBLIC_BACKEND_URL:', process.env.NEXT_PUBLIC_BACKEND_URL);
  console.log('NODE_ENV:', process.env.NODE_ENV);
  console.log('========================');
}

// Auto-run debug on import
debugEnvironment(); 