import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_auth/resetPassword')({
  component: ResetPasswordPage,
})

function ResetPasswordPage() {
  
}