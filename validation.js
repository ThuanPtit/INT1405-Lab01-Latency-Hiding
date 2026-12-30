/**
 * validation.js
 * Bộ luật kiểm tra dữ liệu đăng ký dùng chung cho server (Task 1) và client (Task 2).
 * Nguồn sự thật duy nhất nằm ở public/rules.js; file này chỉ re-export để
 * server.js dùng `require('./validation')` như cũ.
 */

'use strict'

const { validateRegistration, RULES } = require('./public/rules.js')

module.exports = { validateRegistration, RULES }
