"use client";

import { SelectField } from "@/components/SelectField";
import { usePermissions } from "@/hooks/usePermissions";
import type { LmsRbacRole } from "@/types/lms";

type Props = {
  roles: LmsRbacRole[];
  value: string;
  onChange: (roleId: string) => void;
  disabled?: boolean;
  className?: string;
};

/** Picks a role for someone. Roles that can do more than you are shown but not offered. */
export function RoleSelect({ roles, value, onChange, disabled, className }: Props) {
  const { can } = usePermissions();
  return (
    <SelectField
      aria-label="Vai trò"
      className={className}
      value={value}
      placeholder="Chọn vai trò"
      disabled={disabled}
      options={roles.map((r) => {
        const allowed = r.permission_codes.every(can);
        return {
          value: String(r.id),
          label: allowed ? r.name : `${r.name} (cao hơn quyền của bạn)`,
          disabled: !allowed,
        };
      })}
      onChange={onChange}
    />
  );
}
