// Single source of truth for "can this student apply to this job?"
export const checkEligibility = (student, job) => {
  const reasons = [];
  if (job.status !== "Open") reasons.push("This job is closed for applications.");
  if (new Date(job.deadline) < new Date()) reasons.push("The application deadline has passed.");
  if (student.cgpa < job.minCgpa)
    reasons.push(`Minimum CGPA required is ${job.minCgpa}; your CGPA is ${student.cgpa}.`);
  if (job.eligibleDepartments?.length && !job.eligibleDepartments.includes(student.department))
    reasons.push(`Your department (${student.department}) is not eligible. Eligible: ${job.eligibleDepartments.join(", ")}.`);
  if (student.backlogs > job.maxBacklogs)
    reasons.push(`A maximum of ${job.maxBacklogs} backlog(s) is allowed; you have ${student.backlogs}.`);
  return { eligible: reasons.length === 0, reasons };
};

// Mongo filter: students who satisfy a job's criteria
export const eligibleStudentFilter = (job) => ({
  cgpa: { $gte: job.minCgpa },
  backlogs: { $lte: job.maxBacklogs },
  ...(job.eligibleDepartments?.length ? { department: { $in: job.eligibleDepartments } } : {}),
});

// Mongo filter: open jobs a student is eligible for
export const eligibleJobFilter = (student) => ({
  status: "Open",
  deadline: { $gte: new Date() },
  minCgpa: { $lte: student.cgpa },
  maxBacklogs: { $gte: student.backlogs },
  $or: [{ eligibleDepartments: { $size: 0 } }, { eligibleDepartments: student.department }],
});
