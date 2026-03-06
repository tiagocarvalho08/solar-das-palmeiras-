$files = @(
    "backend/README.md",
    "backend/src/app.module.ts",
    "backend/src/modules/client-registry.ts",
    "backend/src/modules/core-registry.ts",
    "backend/src/modules/modules/modules.service.ts",
    "backend/src/modules/background-jobs/background-job.entity.ts",
    "backend/src/modules/background-jobs/background-jobs.controller.ts",
    "backend/src/modules/background-jobs/background-jobs.module.ts",
    "backend/src/modules/background-jobs/background-jobs.service.ts",
    "backend/src/modules/background-jobs/dto/job-handler.interface.ts",
    "backend/src/modules/background-jobs/migrations/1772817997456-CreateBackgroundJobsTable.ts",
    "backend/src/modules/background-jobs/module.json",
    "backend/src/modules/permissions/dto/permission-group-home.dto.ts",
    "backend/src/modules/permissions/entities/permission-group-home.entity.ts",
    "backend/src/modules/permissions/migrations/1772213893000-CreatePermissionGroupHomeTable.ts",
    "backend/src/modules/permissions/module.json",
    "backend/src/modules/permissions/permission-groups.controller.ts",
    "backend/src/modules/permissions/permissions-sync.service.ts",
    "backend/src/modules/permissions/permissions.controller.ts",
    "backend/src/modules/permissions/permissions.module.ts",
    "backend/src/modules/permissions/permissions.service.ts",
    "frontend/README.md",
    "frontend/src/App.tsx",
    "frontend/src/core/i18n/config.ts",
    "frontend/src/modules/ClientRoutes.tsx",
    "frontend/src/modules/CoreRoutes.tsx",
    "frontend/src/modules/auth/ui/LoginPageV2.tsx",
    "frontend/src/modules/home/RedirectHome.tsx",
    "frontend/src/modules/core/background-jobs/BackgroundJobsModule.tsx",
    "frontend/src/modules/core/background-jobs/api/backgroundJobsApi.ts",
    "frontend/src/modules/core/background-jobs/i18n/locales.ts",
    "frontend/src/modules/core/background-jobs/ui/BackgroundJobsList.tsx",
    "frontend/src/modules/permissions/api/permissionsApi.ts",
    "frontend/src/modules/permissions/i18n/permissions.ts",
    "frontend/src/modules/permissions/ui/RoleBasedHomePage.tsx",
    "README.md",
    "changes.patch",
    "diff_output.txt",
    "readme_stats.txt",
    "sandbox_module.json",
    "sandbox_permissions.module.ts",
    "sandbox_permissions.service.ts",
    "sandbox_permissionsApi.ts",
    "sandbox_permissions_i18n.ts"
)

foreach ($file in $files) {
    try {
        git checkout origin/client-bravo-2603052209 -- $file
        Write-Host "Success: $file"
    }
    catch {
        Write-Host "Failed: $file"
    }
}
