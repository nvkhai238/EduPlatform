import { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import ReCAPTCHA from "react-google-recaptcha";
import logoImg from "@/assets/logo_tran.png";
import eyeClose from "@/assets/eye-crossed.svg";
import eyeOpen from "@/assets/eye.svg";

function RegisterPage() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const recaptchaRef = useRef<ReCAPTCHA>(null);
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.currentTarget.id]: e.currentTarget.value,
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (formData.password.length < 3) {
      setError("Mat khau qua ngan");
      return;
    }

    setError(null);
    alert("Du lieu chuan bi gui di " + formData);
  };

  return (
    <div className="login-page">
      <img src="https://api.builder.io/api/v1/image/assets/TEMP/db8bfcedbe869711f9de3ea8efd60894d00ff1cc?width=290" className="deco deco-top-center" alt="" aria-hidden="true" />
      <img src="https://api.builder.io/api/v1/image/assets/TEMP/2885e86fea164444372a04ba4ef01a015367e79a?width=951" className="deco deco-bottom-left" alt="" aria-hidden="true" />
      <img src="https://api.builder.io/api/v1/image/assets/TEMP/3cf0c23d961e0631bbc0e91a63875f29e17545dd?width=1029" className="deco deco-bottom-right" alt="" aria-hidden="true" />

      <div className="login-inner">
        <img src="https://api.builder.io/api/v1/image/assets/TEMP/b234dfbb9c93227411ba616525fb8c00c722893c?width=290" className="deco-inner deco-inner-top" alt="" aria-hidden="true" />
        <img src="https://api.builder.io/api/v1/image/assets/TEMP/7a4625fb56187a8fc3d36bce68965531ea311c5f?width=951" className="deco-inner deco-inner-right" alt="" aria-hidden="true" />
        <img src="https://api.builder.io/api/v1/image/assets/TEMP/91ba2d86d692968bc19be8e30787a67025d46dec?width=951" className="deco-inner deco-inner-left-bottom" alt="" aria-hidden="true" />
        <img src="https://api.builder.io/api/v1/image/assets/TEMP/19fa00494b0cdd18e21350cf9ebfa9875dde334c?width=1029" className="deco-inner deco-inner-right-bottom" alt="" aria-hidden="true" />

        <div className="login-card">
          <div className="login-logo flex flex-col items-center -mt-4 -mb-12 relative z-10">
            <img src={logoImg} alt="Logo" className="h-40 w-auto object-contain" />
          </div>
          <div className="login-form-wrapper relative z-20">
            <h1 className="login-title">Register</h1>

            {error && <p className="text-red-500 text-sm text-center mb-4">{error}</p>}

            <form className="login-fields" onSubmit={handleSubmit}>
              <div className="field-group">
                <label className="field-label" htmlFor="fullName">
                  Full Name
                </label>
                <input id="fullName" type="text" placeholder="Nguyễn Văn A" onChange={handleChange} value={formData.fullName} className="field-input" required />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="email">
                  Email
                </label>
                <input id="email" type="email" placeholder="temp@gmail.com" onChange={handleChange} value={formData.email} className="field-input" required />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="password">
                  Password
                </label>
                <div className="password-wrapper">
                  <input id="password" type={showPassword ? "text" : "password"} placeholder="******" onChange={handleChange} value={formData.password} className="field-input password-input" required />
                  <button type="button" className="eye-btn" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword && <img src={eyeOpen} alt="eyeBtn" className="h-5"></img>}
                    {!showPassword && <img src={eyeClose} alt="eyeBtn" className="h-5"></img>}
                  </button>
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="confirmPassword">
                  Confirm Password
                </label>
                <div className="password-wrapper">
                  <input id="password" type={showPassword ? "text" : "password"} placeholder="******" onChange={handleChange} value={formData.confirmPassword} className="field-input password-input" required />
                  <button type="button" className="eye-btn" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword && <img src={eyeOpen} alt="eyeBtn" className="h-5"></img>}
                    {!showPassword && <img src={eyeClose} alt="eyeBtn" className="h-5"></img>}
                  </button>
                </div>
              </div>

              <div className="flex justify-center my-4 scale-90">
                <ReCAPTCHA
                  ref={recaptchaRef}
                  sitekey="6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI"
                  onChange={(token) => {
                    setRecaptchaToken(token);
                  }}
                />
              </div>

              <button type="submit" className="signin-btn">
                Sign up
              </button>
              <p className="or-divider">or register with</p>
              <div className="social-buttons">
                <button type="button" className="social-btn" aria-label="Continue with Google">
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <g clipPath="url(#clip0_google)">
                      <path
                        d="M16.9087 6.86531H16.221V6.82988H8.53735V10.2448H13.3622C12.6583 12.2327 10.7669 13.6598 8.53735 13.6598C5.7085 13.6598 3.41494 11.3662 3.41494 8.53735C3.41494 5.7085 5.7085 3.41494 8.53735 3.41494C9.84314 3.41494 11.0311 3.90755 11.9356 4.71219L14.3504 2.2974C12.8257 0.876359 10.7861 0 8.53735 0C3.8226 0 0 3.8226 0 8.53735C0 13.2521 3.8226 17.0747 8.53735 17.0747C13.2521 17.0747 17.0747 13.2521 17.0747 8.53735C17.0747 7.96492 17.0158 7.40615 16.9087 6.86531Z"
                        fill="#FFC107"
                      />
                      <path d="M0.98378 4.56364L3.78873 6.62072C4.5477 4.74165 6.38579 3.41494 8.53678 3.41494C9.84256 3.41494 11.0305 3.90755 11.9351 4.71219L14.3499 2.2974C12.8251 0.876359 10.7855 0 8.53678 0C5.25758 0 2.41379 1.85132 0.98378 4.56364Z" fill="#FF3D00" />
                      <path d="M8.53748 17.075C10.7427 17.075 12.7464 16.2311 14.2613 14.8587L11.619 12.6228C10.7331 13.2965 9.65052 13.6609 8.53748 13.66C6.31692 13.66 4.43144 12.2441 3.72113 10.2682L0.937103 12.4132C2.35004 15.178 5.21944 17.075 8.53748 17.075Z" fill="#4CAF50" />
                      <path d="M16.9086 6.86533H16.221V6.8299H8.53734V10.2448H13.3622C13.0255 11.191 12.419 12.0177 11.6176 12.6229L11.6189 12.6221L14.2612 14.858C14.0742 15.0279 17.0747 12.806 17.0747 8.53737C17.0747 7.96494 17.0158 7.40617 16.9086 6.86533Z" fill="#1976D2" />
                    </g>
                    <defs>
                      <clipPath id="clip0_google">
                        <rect width="17.075" height="17.075" rx="8.5375" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </button>

                <button type="button" className="social-btn" aria-label="Continue with GitHub">
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <g clipPath="url(#clip0_github)">
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M8.5375 0C3.82053 0 0 3.82053 0 8.5375C0 12.3153 2.44386 15.5062 5.83752 16.6375C6.26439 16.7122 6.42447 16.456 6.42447 16.2319C6.42447 16.0292 6.4138 15.3568 6.4138 14.6418C4.26875 15.0367 3.71381 14.1189 3.54306 13.6387C3.44702 13.3932 3.03081 12.6355 2.66797 12.4327C2.36916 12.2727 1.94228 11.8778 2.6573 11.8671C3.32963 11.8565 3.80986 12.4861 3.96994 12.7422C4.73831 14.0335 5.96558 13.6707 6.45648 13.4466C6.53119 12.8916 6.7553 12.5181 7.00075 12.3047C5.10116 12.0912 3.11619 11.3549 3.11619 8.08928C3.11619 7.16083 3.44702 6.39245 3.99128 5.79483C3.90591 5.58139 3.60709 4.7063 4.07666 3.53239C4.07666 3.53239 4.79167 3.30828 6.42447 4.40748C7.10747 4.21539 7.83316 4.11934 8.55884 4.11934C9.28453 4.11934 10.0102 4.21539 10.6932 4.40748C12.326 3.29761 13.041 3.53239 13.041 3.53239C13.5106 4.7063 13.2118 5.58139 13.1264 5.79483C13.6707 6.39245 14.0015 7.15016 14.0015 8.08928C14.0015 11.3655 12.0059 12.0912 10.1063 12.3047C10.4158 12.5715 10.6825 13.0837 10.6825 13.8841C10.6825 15.026 10.6719 15.9438 10.6719 16.2319C10.6719 16.456 10.832 16.7228 11.2588 16.6375C12.9536 16.0652 14.4264 14.976 15.4697 13.5229C16.5131 12.0699 17.0745 10.3263 17.075 8.5375C17.075 3.82053 13.2545 0 8.5375 0Z"
                        fill="black"
                      />
                    </g>
                    <defs>
                      <clipPath id="clip0_github">
                        <rect width="17.075" height="17.075" rx="8.5375" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </button>

                <button type="button" className="social-btn" aria-label="Continue with Facebook">
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <g clipPath="url(#clip0_facebook)">
                      <path
                        d="M17.075 8.58979C17.075 3.84508 13.2523 -0.00106812 8.5375 -0.00106812C3.82053 -9.27597e-07 -0.00213623 3.84508 -0.00213623 8.59086C-0.00213623 12.8778 3.12045 16.4315 7.20138 17.0761V11.0731H5.03499V8.59086H7.20351V6.6966C7.20351 4.54408 8.4788 3.35524 10.4286 3.35524C11.3634 3.35524 12.3399 3.52279 12.3399 3.52279V5.63582H11.2631C10.2034 5.63582 9.87255 6.29854 9.87255 6.97834V8.58979H12.2396L11.8618 11.0721H9.87148V17.075C13.9524 16.4304 17.075 12.8767 17.075 8.58979Z"
                        fill="#059BE5"
                      />
                    </g>
                    <defs>
                      <clipPath id="clip0_facebook">
                        <rect width="17.075" height="17.075" rx="8.5375" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </button>
              </div>

              {/* Register link */}
              <p className="register-text">
                Already have an account?{" "}
                <Link to="/login " className="register-link">
                  Sign in here
                </Link>
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
