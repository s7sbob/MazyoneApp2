export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export const validateEmail = (email: string): ValidationResult => {
  if (!email) {
    return { isValid: false, error: 'البريد الإلكتروني مطلوب' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { isValid: false, error: 'البريد الإلكتروني غير صحيح' };
  }

  return { isValid: true };
};

export const validatePassword = (password: string): ValidationResult => {
  if (!password) {
    return { isValid: false, error: 'كلمة المرور مطلوبة' };
  }

  if (password.length < 8) {
    return { isValid: false, error: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل' };
  }

  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  if (!hasLower || !hasUpper || !hasNumber || !hasSpecial) {
    return {
      isValid: false,
      error: 'كلمة المرور يجب أن تحتوي على أحرف كبيرة وصغيرة وأرقام ورموز خاصة'
    };
  }

  return { isValid: true };
};

export const validateName = (name: string): ValidationResult => {
  if (!name || name.trim().length === 0) {
    return { isValid: false, error: 'الاسم مطلوب' };
  }

  if (name.trim().length < 2) {
    return { isValid: false, error: 'الاسم يجب أن يكون حرفين على الأقل' };
  }

  return { isValid: true };
};

export const validatePhone = (phone: string): ValidationResult => {
  if (!phone) {
    return { isValid: false, error: 'رقم الهاتف مطلوب' };
  }

  const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
  if (!phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''))) {
    return { isValid: false, error: 'رقم الهاتف غير صحيح' };
  }

  return { isValid: true };
};

export const validateReferralCode = (code: string): ValidationResult => {
  if (!code) {
    return { isValid: true }; // Referral code is optional
  }

  if (code.length !== 6) {
    return { isValid: false, error: 'كود الإحالة يجب أن يكون 6 أحرف' };
  }

  return { isValid: true };
};
