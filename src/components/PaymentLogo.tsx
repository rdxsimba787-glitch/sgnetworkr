import type {PaymentMethodId} from '../types';

export function PaymentLogo({method, className = 'w-10 h-10'}: {method: PaymentMethodId; className?: string}) {
  if (method === 'bkash') {
    return (
      <div
        className={`${className} rounded-xl flex items-center justify-center font-head text-white shrink-0`}
        style={{background: 'linear-gradient(135deg, #E2136E, #B50B56)'}}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
          <path d="M8 7l10 5-5 13-5-18z" fill="#fff" fillOpacity="0.95" />
          <path d="M18 12l7-2-6 10-1-8z" fill="#FFD1E3" />
        </svg>
      </div>
    );
  }
  if (method === 'nagad') {
    return (
      <div
        className={`${className} rounded-xl flex items-center justify-center font-head text-white shrink-0`}
        style={{background: 'linear-gradient(135deg, #ED1C24, #F7941D)'}}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
          <circle cx="16" cy="16" r="10" stroke="#fff" strokeWidth="2.5" />
          <path d="M12 20V12l8 8V12" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }
  if (method === 'rocket') {
    return (
      <div
        className={`${className} rounded-xl flex items-center justify-center font-head text-white shrink-0`}
        style={{background: 'linear-gradient(135deg, #8C3494, #5E1B66)'}}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
          <path d="M21 6c-4 1-8 5-10 10l5 5c5-2 9-6 10-10l-5-5z" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
          <path d="M11 16l-4 1 3 3 1-4zM16 21l-1 4-3-3 4-1z" fill="#fff" />
        </svg>
      </div>
    );
  }
  if (method === 'paypal') {
    return (
      <div
        className={`${className} rounded-xl flex items-center justify-center font-head text-white shrink-0`}
        style={{background: 'linear-gradient(135deg, #003087, #0070BA)'}}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
          <path
            d="M11 24l1.5-9.5h4.8c3.2 0 5.2-1.6 5.7-4.5.4-2.5-1.1-4-4.2-4H11.5L8.5 24H11z"
            fill="#fff"
          />
          <path
            d="M14.5 26l1-6.5h3.8c2.6 0 4.3-1.3 4.7-3.6.3-1.9-.9-3.1-3.4-3.1h-4.6L13.5 26h1z"
            fill="#93C5FD"
            fillOpacity="0.85"
          />
        </svg>
      </div>
    );
  }
  return (
    <div
      className={`${className} rounded-xl flex items-center justify-center font-head text-white shrink-0`}
      style={{background: 'linear-gradient(135deg, #097939, #F37021)'}}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
        <path d="M11 8l9 8-9 8" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 8l9 8-9 8" stroke="#FED7AA" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
