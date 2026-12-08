// Cột chuẩn mock v3: áp dụng diff B1 trong review lần 2 lên baseline v2.
// Diff tham chiếu DBML 07/12; các cột ngoài diff giữ nguyên (xem docs/data-structure.md).
export const ERD_COLUMNS = Object.freeze(
  Object.fromEntries(
    Object.entries({
      users:
        'id email password_hash full_name phone role status created_at updated_at created_by updated_by',
      candidate_profiles:
        'user_id location_id is_searchable ai_consent_at updated_at updated_by',
      companies:
        'id name status reject_reason reviewed_by reviewed_at created_at updated_at created_by updated_by',
      company_members: 'user_id company_id created_at',
      categories: 'id type name created_at updated_at created_by updated_by',
      skills: 'id name created_at updated_at created_by updated_by',
      jobs: 'id company_id created_by industry_id location_id title description requirements benefits job_type job_level headcount salary_min salary_max is_negotiable deadline status reject_reason reviewed_by reviewed_at view_count published_at created_at updated_at updated_by',
      job_skills: 'job_id skill_id',
      cvs: 'id candidate_id title template_code summary is_default created_at updated_at created_by updated_by',
      cv_skills: 'cv_id skill_id',
      saved_jobs: 'candidate_id job_id saved_at',
      applications:
        'id job_id cv_id cover_letter cv_snapshot status match_score hr_rating applied_at updated_at updated_by',
      interviews:
        'id application_id scheduled_at mode location_or_link note created_by created_at updated_at updated_by',
      notifications: 'id user_id title message link_url is_read created_at',
      audit_logs:
        'id actor_id action entity_type entity_id detail ip_address created_at',
    }).map(([table, fields]) => [table, Object.freeze(fields.split(' '))]),
  ),
);

// Lấp null cho cột tùy chọn; từ chối lỗi chính tả hoặc cột không có trong sơ đồ.
export function makeRow(table, values) {
  const keys = ERD_COLUMNS[table];
  if (!keys) throw new TypeError('Bảng mock không tồn tại: ' + table);
  for (const key of Object.keys(values)) {
    if (!keys.includes(key))
      throw new TypeError('Cột mock ngoài ERD: ' + table + '.' + key);
  }
  return Object.fromEntries(keys.map((key) => [key, values[key] ?? null]));
}

export function hasExactColumns(table, row) {
  const keys = ERD_COLUMNS[table];
  return (
    !!row &&
    Object.keys(row).length === keys.length &&
    keys.every((key) => Object.hasOwn(row, key))
  );
}
