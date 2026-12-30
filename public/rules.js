/**
 * public/rules.js — NGUỒN SỰ THẬT DUY NHẤT cho bộ luật đăng ký.
 *
 * File này chạy được ở cả hai nơi:
 *   - Server (Node): validation.js `require('./public/rules.js')`.
 *   - Client (trình duyệt): index.html nạp `<script src="rules.js">` trước app.js;
 *     trình duyệt nhận biến toàn cục `window.RegistrationRules`.
 *
 * Nhờ vậy luật validate ở client và server luôn giống nhau, không còn copy tay 2 nơi.
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory()
  } else {
    root.RegistrationRules = factory()
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict'

  const RULES = {
    fullName: {
      test: (v) => typeof v === 'string' && v.trim().length >= 2 && v.trim().length <= 60,
      message: 'Họ tên phải từ 2 đến 60 ký tự.',
    },
    email: {
      test: (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(v.trim()),
      message: 'Email không đúng định dạng (ví dụ: ten@domain.com).',
    },
    phone: {
      test: (v) => typeof v === 'string' && /^(0\d{9}|\+84\d{9})$/.test(v.trim()),
      message: 'Số điện thoại phải là 10 số bắt đầu bằng 0 (hoặc +84...).',
    },
    password: {
      test: (v) => typeof v === 'string' && v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v),
      message: 'Mật khẩu tối thiểu 8 ký tự, phải có cả chữ và số.',
    },
    sport: {
      test: (v) => typeof v === 'string' && ['BONG_DA', 'CAU_LONG', 'PICKLEBALL', 'TENNIS'].includes(v),
      message: 'Vui lòng chọn môn thể thao.',
    },
    agree: {
      test: (v) => v === true,
      message: 'Bạn phải đồng ý với điều khoản sử dụng.',
    },
  }

  /**
   * @param {Record<string, unknown>} payload
   * @returns {{ valid: boolean, errors: Record<string, string>, checkedFields: number }}
   */
  function validateRegistration(payload = {}) {
    const errors = {}

    for (const [field, rule] of Object.entries(RULES)) {
      if (!rule.test(payload[field])) errors[field] = rule.message
    }

    // Luật phụ thuộc nhiều trường: nhập lại mật khẩu phải là chuỗi và trùng khớp.
    // Kiểm tra kiểu tường minh để hai giá trị undefined không bị coi là "bằng nhau".
    const passwordMissing = typeof payload.password !== 'string' || payload.password.length === 0
    const confirmMissing =
      typeof payload.confirmPassword !== 'string' || payload.confirmPassword.length === 0
    if (passwordMissing || confirmMissing || payload.confirmPassword !== payload.password) {
      errors.confirmPassword = 'Mật khẩu nhập lại không khớp.'
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
      checkedFields: Object.keys(RULES).length + 1,
    }
  }

  return { validateRegistration, RULES }
})
