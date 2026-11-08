import {
  SkeletonLayout,
  SkButton,
  SkField,
  SkText,
} from "../../shared/LoadingSkeleton";

export function AuthFormSkeleton({ register = false }: { register?: boolean }) {
  return (
    <SkeletonLayout>
      <div className="auth-form-card">
        <h1>
          <SkText width="85%" />
        </h1>
        <div className="auth-form">
          {register && <SkField height={56} />}
          <SkField height={56} />
          <div>
            <SkField height={56} />
            {register && (
              <small className="sk-auth-helper">
                <SkText width="90%" />
              </small>
            )}
          </div>
          <SkButton width="100%" />
        </div>
        <p className="auth-switch">
          <SkText width="90%" />
        </p>
        <div className="auth-divider">
          <SkText width={35} />
        </div>
        <SkButton width="100%" />
      </div>
    </SkeletonLayout>
  );
}
