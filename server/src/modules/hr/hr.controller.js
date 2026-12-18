const { Employee, Attendance, Payroll, SalesTarget } = require('./hr.model');
const financeService = require('../finance/finance.service');
const { ACCOUNT_CODES } = require('../../common/constants');
const { Account } = require('../finance/finance.model');
const { withTransaction } = require('../../config/db');
const { logAudit } = require('../compliance/compliance.service');

// Employees
const getEmployees = async (req, res, next) => {
  try {
    const employees = await Employee.find({ tenantId: req.user.tenantId, active: true }).sort({ name: 1 });
    res.json({ success: true, data: employees });
  } catch (err) {
    next(err);
  }
};

const createEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.create({
      ...req.body,
      tenantId: req.user.tenantId,
      branchId: req.user.branchId
    });
    res.status(201).json({ success: true, data: employee });
  } catch (err) {
    next(err);
  }
};

// Attendance
const getAttendance = async (req, res, next) => {
  try {
    const { date } = req.query;
    const query = { tenantId: req.user.tenantId };
    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      const nextD = new Date(d);
      nextD.setDate(nextD.getDate() + 1);
      query.date = { $gte: d, $lt: nextD };
    }

    const records = await Attendance.find(query).sort({ date: -1 });
    res.json({ success: true, data: records });
  } catch (err) {
    next(err);
  }
};

const markAttendance = async (req, res, next) => {
  try {
    const { employeeId, status, checkInTime, fieldLocation, chemistVisited, notes } = req.body;
    const employee = await Employee.findById(employeeId);
    if (!employee) return res.status(404).json({ success: false, error: 'Employee not found' });

    const attendance = await Attendance.create({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      employeeId: employee._id,
      employeeName: employee.name,
      status: status || 'PRESENT',
      checkInTime: checkInTime || new Date().toLocaleTimeString(),
      fieldLocation,
      chemistVisited,
      notes
    });

    res.status(201).json({ success: true, data: attendance });
  } catch (err) {
    next(err);
  }
};

// Monthly Payroll Run
const runMonthlyPayroll = async (req, res, next) => {
  try {
    const { month } = req.body; // e.g. '2026-11'
    if (!month) return res.status(400).json({ success: false, error: 'Month (YYYY-MM) is required' });

    const employees = await Employee.find({ tenantId: req.user.tenantId, active: true });
    const payrollResults = [];
    let totalGrossPaise = 0;
    let totalNetPaise = 0;
    let totalDeductionsPaise = 0;

    for (const emp of employees) {
      const basic = emp.salaryStructure?.basicPaise || 2000000; // ₹20k
      const hra = emp.salaryStructure?.hraPaise || 800000;    // ₹8k
      const allowances = emp.salaryStructure?.allowancesPaise || 400000; // ₹4k

      // Sales incentive if target achieved
      const target = await SalesTarget.findOne({ tenantId: req.user.tenantId, employeeId: emp._id, month });
      let incentivePaise = 0;
      if (target && target.achievedPaise >= target.targetPaise) {
        incentivePaise = Math.round((target.achievedPaise * (target.incentivePercent || 2)) / 100);
      }

      const gross = basic + hra + allowances + incentivePaise;
      const pfPaise = Math.round((basic * (emp.salaryStructure?.pfPercent || 12)) / 100);
      const esiPaise = Math.round((gross * (emp.salaryStructure?.esiPercent || 0.75)) / 100);
      const deductions = pfPaise + esiPaise;
      const net = gross - deductions;

      totalGrossPaise += gross;
      totalNetPaise += net;
      totalDeductionsPaise += deductions;

      const payroll = await Payroll.findOneAndUpdate(
        { tenantId: req.user.tenantId, payrollMonth: month, employeeId: emp._id },
        {
          tenantId: req.user.tenantId,
          branchId: req.user.branchId,
          payrollMonth: month,
          employeeId: emp._id,
          employeeCode: emp.code,
          employeeName: emp.name,
          designation: emp.designation,
          daysPresent: 26,
          basicPaise: basic,
          hraPaise: hra,
          allowancesPaise: allowances,
          incentivesPaise: incentivePaise,
          grossSalaryPaise: gross,
          deductions: { pfPaise, esiPaise, tdsPaise: 0 },
          totalDeductionsPaise: deductions,
          netSalaryPaise: net,
          isPaid: true
        },
        { upsert: true, new: true }
      );

      payrollResults.push(payroll);
    }

    // Post Balanced Payroll Journal Voucher:
    // Debit: Salary Expense (5101) = totalGrossPaise
    // Credit: Bank HDFC (1002) = totalNetPaise
    // Credit: Accounts Payable / Statutory Deductions (2100) = totalDeductionsPaise
    const salaryExpAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.SALARY_EXPENSE });
    const bankAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.BANK_HDFC });
    const deductionsAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.ACCOUNTS_PAYABLE });

    if (salaryExpAccount && bankAccount) {
      await financeService.postJournalEntry({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        refType: 'PAYROLL',
        refDocNo: `PAYROLL-${month}`,
        narration: `Monthly staff payroll and incentives disbursement for ${month}`,
        lines: [
          {
            accountId: salaryExpAccount._id,
            accountCode: salaryExpAccount.code,
            accountName: salaryExpAccount.name,
            debitPaise: totalGrossPaise,
            creditPaise: 0
          },
          {
            accountId: bankAccount._id,
            accountCode: bankAccount.code,
            accountName: bankAccount.name,
            debitPaise: 0,
            creditPaise: totalNetPaise
          },
          {
            accountId: deductionsAccount._id,
            accountCode: deductionsAccount.code,
            accountName: `${deductionsAccount.name} - Statutory Deductions`,
            debitPaise: 0,
            creditPaise: totalDeductionsPaise
          }
        ]
      });
    }

    await logAudit({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      actorId: req.user.userId,
      actorName: req.user.name,
      action: 'PAYROLL_PROCESSED',
      entity: 'Payroll',
      entityId: month,
      after: { month, totalNetPaise, employeeCount: employees.length }
    });

    res.json({
      success: true,
      data: {
        month,
        totalGrossPaise,
        totalNetPaise,
        totalDeductionsPaise,
        payrolls: payrollResults
      }
    });
  } catch (err) {
    next(err);
  }
};

const getPayrolls = async (req, res, next) => {
  try {
    const { month } = req.query;
    const query = { tenantId: req.user.tenantId };
    if (month) query.payrollMonth = month;

    const payrolls = await Payroll.find(query).sort({ employeeName: 1 });
    res.json({ success: true, data: payrolls });
  } catch (err) {
    next(err);
  }
};

// Sales Targets
const getSalesTargets = async (req, res, next) => {
  try {
    const targets = await SalesTarget.find({ tenantId: req.user.tenantId });
    res.json({ success: true, data: targets });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getEmployees,
  createEmployee,
  getAttendance,
  markAttendance,
  runMonthlyPayroll,
  getPayrolls,
  getSalesTargets
};
