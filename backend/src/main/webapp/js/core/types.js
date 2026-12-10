// JSDoc cho các entity và DTO mà frontend dự kiến dùng.
// Dữ liệu trình duyệt dùng camelCase; seed không dùng các typedef này trực tiếp.

/** @typedef {'candidate'|'employer'|'admin'} UserRole */

/** @typedef {'active'|'locked'} UserStatus */

/** @typedef {'pending'|'verified'|'rejected'} CompanyStatus */

/** @typedef {'industry'|'location'} CategoryType */

/** @typedef {'full_time'|'part_time'|'remote'|'freelance'|'internship'} JobType */

/** @typedef {'intern'|'fresher'|'junior'|'middle'|'senior'|'manager'} JobLevel */

/** @typedef {'pending'|'published'|'rejected'} JobStatus */

/** @typedef {'submitted'|'screening'|'interview'|'offer'|'hired'|'rejected'|'withdrawn'} ApplicationStatus */

/** @typedef {'online'|'onsite'} InterviewMode */

/** @typedef {'elegant'|'two_column'|'minimal'|'classic'} CvTemplate */

/** @typedef {{id:number, email:string, fullName:string, phone:string|null, role:UserRole, status:UserStatus, createdAt:string}} User */

/** @typedef {{userId:number, locationId:number|null, isSearchable:boolean, aiConsentAt:string|null}} CandidateProfile */

/** @typedef {{id:number, name:string, status:CompanyStatus, rejectReason:string|null, reviewedAt:string|null}} Company */

/** @typedef {{userId:number, companyId:number}} CompanyMember */

/** @typedef {{id:number, type:CategoryType, name:string}} Category */

/** @typedef {{id:number, name:string}} Skill */

/** @typedef {{id:number, companyId:number, industryId:number, locationId:number, title:string, description:string, requirements:string, benefits:string, jobType:JobType, jobLevel:JobLevel, headcount:number, salaryMin:number|null, salaryMax:number|null, isNegotiable:boolean, deadline:string, status:JobStatus, rejectReason:string|null, publishedAt:string|null, viewCount:number, createdAt:string}} Job */

/** @typedef {{jobId:number, skillId:number}} JobSkill */

/** @typedef {{id:number, candidateId:number, title:string, templateCode:CvTemplate, summary:string|null, isDefault:boolean, updatedAt:string}} Cv */

/** @typedef {{cvId:number, skillId:number}} CvSkill */

/** @typedef {{candidateId:number, jobId:number, savedAt:string}} SavedJob */

/** @typedef {{fullName:string, email:string, phone?:string, title:string, summary?:string, templateCode:CvTemplate, skills:string[]}} CvSnapshot */

/** @typedef {{id:number, jobId:number, cvId:number, coverLetter:string, cvSnapshot:CvSnapshot, status:ApplicationStatus, matchScore:number|null, hrRating:number|null, appliedAt:string}} Application */

/** @typedef {{id:number, applicationId:number, scheduledAt:string, mode:InterviewMode, locationOrLink:string, note:string|null}} Interview */

/** @typedef {{id:number, title:string, message:string, linkUrl:string|null, isRead:boolean, createdAt:string}} Notification */

/** @typedef {{id:number, actorId:number|null, action:string, entityType:string, entityId:number|null, detail:unknown, createdAt:string}} AuditLog */

/** @typedef {{id:number, fullName:string, role:UserRole, companyId?:number, companyStatus?:CompanyStatus}} SessionUser */

/** @typedef {{id:number, fullName:string, role:UserRole, companyId?:number, companyStatus?:CompanyStatus}} StoredSession */

/** @typedef {{id:number, title:string, companyName:string, companyVerified:boolean, locationName:string, industryName:string, jobType:JobType, jobLevel:JobLevel, salaryMin:number|null, salaryMax:number|null, isNegotiable:boolean, deadline:string, publishedAt:string|null, skills:string[], isSaved:boolean}} JobCard */

/** @typedef {{keyword?:string, industryId?:number, locationId?:number, jobType?:JobType, jobLevel?:JobLevel, salaryMin?:number, sort:'newest'|'salary'|'views', page:number, size:number}} JobSearchQuery */

/** @typedef {JobCard & {description:string, requirements:string, benefits:string, headcount:number, viewCount:number, hasApplied:boolean}} JobDetail */

/** @typedef {{jobId:number, cvId:number, coverLetter:string}} ApplyForm */

/** @typedef {{id:number, title:string, isDefault:boolean}} CvOption */

/** @typedef {{fullName:string, email:string, phone:string|null, locationId:number|null, isSearchable:boolean, aiConsent:boolean}} ProfileView */

/** @typedef {{id?:number, title:string, templateCode:CvTemplate, summary:string, skillIds:number[], isDefault:boolean}} CvEditor */

/** @typedef {{suggestions:string[]}} AiSuggestion */

/** @typedef {{scheduledAt:string, mode:InterviewMode, locationOrLink:string}} UpcomingInterview */

/** @typedef {{id:number, jobId:number, jobTitle:string, companyName:string, appliedAt:string, status:ApplicationStatus, nextInterview?:UpcomingInterview}} MyApplicationRow */

/** @typedef {{id:number, candidateName:string, candidateEmail:string, jobId:number, jobTitle:string, appliedAt:string, matchScore:number|null, status:ApplicationStatus, hrRating:number|null, coverLetter:string, cvSnapshot:CvSnapshot, interviews:Interview[]}} AtsRow */

/** @typedef {{jobId?:number, minScore?:number, status?:ApplicationStatus}} AtsFilter */

/** @typedef {{applicationId:number, scheduledAt:string, mode:InterviewMode, locationOrLink:string, note?:string}} InterviewForm */

/** @typedef {{title:string, description:string, requirements:string, benefits:string, industryId:number, locationId:number, jobType:JobType, jobLevel:JobLevel, headcount:number, salaryMin?:number, salaryMax?:number, isNegotiable:boolean, deadline:string, skillIds:number[]}} JobForm */

/** @typedef {{id:number, title:string, status:JobStatus, rejectReason?:string|null, publishedAt?:string|null, deadline:string, viewCount:number, applicationCount:number}} EmployerJobRow */

/** @typedef {JobDetail & {submittedBy:string, createdAt:string}} ModerationJob */

/** @typedef {{id:number, name:string, status:CompanyStatus, ownerName:string, ownerEmail:string, createdAt:string}} ModerationCompany */

/** @typedef {{reason:string}} RejectForm */

/** @typedef {{id:number, fullName:string, email:string, role:UserRole, status:UserStatus, companyName?:string, createdAt:string}} AdminUserRow */

/** @typedef {{applied:number, interviewing:number, offers:number, savedJobs:number, upcomingInterviews:MyApplicationRow[]}} CandidateStats */

/** @typedef {{openJobs:number, pendingJobs:number, totalApplications:number, pipeline:Record<ApplicationStatus,number>, upcomingInterviews:AtsRow[]}} EmployerStats */

/** @typedef {{pendingJobs:number, pendingCompanies:number, users:number, lockedUsers:number, latestPendingJobs:ModerationJob[], latestPendingCompanies:ModerationCompany[]}} AdminStats */

/** @typedef {{code:string, message:string, details?:Record<string,string>}} AppError */

/**
 * @template T
 * @typedef {{items:T[], page:number, size:number, total:number}} Page
 */

export {};
