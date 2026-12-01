export interface PasswordGeneratorOptions {
  length: number;
  includeUppercase: boolean;
  includeLowercase: boolean;
  includeNumbers: boolean;
  includeSymbols: boolean;
  avoidAmbiguous: boolean;
}

export const DEFAULT_GENERATOR_OPTIONS: PasswordGeneratorOptions = {
  length: 16,
  includeUppercase: true,
  includeLowercase: true,
  includeNumbers: true,
  includeSymbols: true,
  avoidAmbiguous: false,
};

export class PasswordGenerator {
  private static readonly UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  private static readonly LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
  private static readonly NUMBERS = '0123456789';
  private static readonly SYMBOLS = '!@#$%^&*()_+-=[]{}|;:,.<>?';
  private static readonly AMBIGUOUS = 'Il1O0';

  /**
   * تولید پسورد تصادفی با امنیت بالا با crypto.getRandomValues
   */
  static generate(options: PasswordGeneratorOptions = DEFAULT_GENERATOR_OPTIONS): string {
    let charset = '';
    const guaranteedChars: string[] = [];

    let upper = this.UPPERCASE;
    let lower = this.LOWERCASE;
    let nums = this.NUMBERS;

    if (options.avoidAmbiguous) {
      const isAmbiguous = (c: string) => this.AMBIGUOUS.includes(c);
      upper = upper.split('').filter(c => !isAmbiguous(c)).join('');
      lower = lower.split('').filter(c => !isAmbiguous(c)).join('');
      nums = nums.split('').filter(c => !isAmbiguous(c)).join('');
    }

    if (options.includeUppercase) {
      charset += upper;
      guaranteedChars.push(this.getRandomChar(upper));
    }
    if (options.includeLowercase) {
      charset += lower;
      guaranteedChars.push(this.getRandomChar(lower));
    }
    if (options.includeNumbers) {
      charset += nums;
      guaranteedChars.push(this.getRandomChar(nums));
    }
    if (options.includeSymbols) {
      charset += this.SYMBOLS;
      guaranteedChars.push(this.getRandomChar(this.SYMBOLS));
    }

    if (!charset) {
      charset = lower; // پیش‌فرض اگر هیچ گزینه‌ای تیک نخورده بود
    }

    const remainingLength = Math.max(0, options.length - guaranteedChars.length);
    const randomChars: string[] = [];

    const randomValues = new Uint32Array(remainingLength);
    crypto.getRandomValues(randomValues);

    for (let i = 0; i < remainingLength; i++) {
      randomChars.push(charset[randomValues[i] % charset.length]);
    }

    // ادغام و بُر زدن تصادفی کاراکترها
    const allChars = [...guaranteedChars, ...randomChars];
    return this.shuffle(allChars).join('');
  }

  private static getRandomChar(source: string): string {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    return source[array[0] % source.length];
  }

  private static shuffle(array: string[]): string[] {
    const randomValues = new Uint32Array(array.length);
    crypto.getRandomValues(randomValues);

    for (let i = array.length - 1; i > 0; i--) {
      const j = randomValues[i] % (i + 1);
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  /**
   * ارزیابی قدرت پسورد (امتیاز ۰ تا ۱۰۰ و برچسب فارسی)
   */
  static calculateStrength(password: string): {
    score: number; // 0 - 100
    label: 'بسیار ضعیف' | 'ضعیف' | 'متوسط' | 'قوی' | 'بسیار قوی';
    color: string;
  } {
    if (!password) {
      return { score: 0, label: 'بسیار ضعیف', color: '#f43f5e' };
    }

    let points = 0;

    // طول
    if (password.length >= 8) points += 20;
    if (password.length >= 12) points += 20;
    if (password.length >= 16) points += 20;

    // تنوع کاراکتر
    if (/[a-z]/.test(password)) points += 10;
    if (/[A-Z]/.test(password)) points += 10;
    if (/[0-9]/.test(password)) points += 10;
    if (/[^A-Za-z0-9]/.test(password)) points += 10;

    const score = Math.min(100, points);

    if (score < 40) {
      return { score, label: 'بسیار ضعیف', color: '#f43f5e' }; // قرمز
    } else if (score < 60) {
      return { score, label: 'ضعیف', color: '#f97316' }; // نارنجی
    } else if (score < 80) {
      return { score, label: 'متوسط', color: '#eab308' }; // زرد
    } else if (score < 95) {
      return { score, label: 'قوی', color: '#10b981' }; // سبز
    } else {
      return { score, label: 'بسیار قوی', color: '#06b6d4' }; // فیروزه‌ای
    }
  }
}
