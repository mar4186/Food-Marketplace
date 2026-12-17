import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import '../styles/Verification.css';
import axios from 'axios';

function Verification(){

    const [otp, setOtp] = useState('');
    const [otpError, setOtpError] = useState('');

    const location = useLocation();
    const email = location.state?.email;
    const navigate = useNavigate();
    const API_URL = import.meta.env.VITE_API_URL;

    const handleVerification = async(e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setOtpError('');

        try{
            const res = await axios.post(`${API_URL}/auth/verify-otp`, {email, otp});

            if(!email){
                navigate('/forgot-password');
                return;
            }

            const token = res.data.resetToken;

            sessionStorage.setItem(
                'resetToken',
                token
            );

            sessionStorage.setItem(
                'user',
                JSON.stringify(res.data.user)
            );

            navigate('/reset-password');
        }
        catch(err: any){
            console.error('Verification failed: ', err);

            setOtpError(err.response?.data?.message || 'Something went wrong. Please try again');
        }
    }

    return(
        <div className='verification-page'>
            <div className='verification-container'>
                <div className='verification-header'>
                    <h1>Verification</h1>
                    <p>Enter the code that was sent to your email</p>

                    {otpError && (<p className='error-message'>{otpError}</p>)}
                </div>

                <form className='verification-form' onSubmit={handleVerification}>
                    <label htmlFor='otp'>Verification Code</label>
                    <input
                        id='otp'
                        type='text'
                        placeholder='Enter OTP'
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                    ></input>

                    <button type='submit' className='btn'>Reset password</button>
                </form>

                <Link to='/forgot-password' className="btn">Back to email</Link>
            </div>
        </div>
    )
}

export default Verification;