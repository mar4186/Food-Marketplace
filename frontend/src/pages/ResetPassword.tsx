import { useNavigate } from 'react-router-dom';
import '../styles/ResetPassword.css';
import { useState } from 'react';
import axios from 'axios';

function ResetPassword(){
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [resetSuccess, setResetSuccess] = useState('');

    const navigate = useNavigate();
    const API_URL = import.meta.env.VITE_API_URL;

    const handleResetPassword = async(e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setPasswordError('');

        try{
            const resetToken = sessionStorage.getItem('resetToken');

            if(!resetToken){
                navigate('/forgot-password');
                return;
            }

            const res = await axios.post(
                `${API_URL}/auth/reset-password`, 
                {newPassword: newPassword, confirmNewPassword: confirmNewPassword}, 
                { headers: { Authorization: `Bearer ${resetToken}`}}
            );

            setResetSuccess(res.data.message);

            sessionStorage.removeItem('resetToken');

            setTimeout(() => {navigate('/');}, 3000);
        }
        catch(err: any){
            console.error('Reset password failed: ', err);

            setPasswordError(err.response?.data?.message || 'Something went wrong. Please try again');
        }

    }

    return(
        <div className='reset-password-page'>
            <div className='reset-password-container'>
                <div className='reset-password-header'>
                    <h1>Reset Password</h1>
                    <p>Enter your new password</p>

                    {passwordError && (<p className='error-message'>{passwordError}</p>)}
                    {resetSuccess && (<p className='success-message'>{resetSuccess}</p>)}
                </div>

                <form className='update-password-form' onSubmit={handleResetPassword}>
                <label htmlFor='new-password'>New password</label>
                <input
                    id='new-password'
                    type='password'
                    placeholder='Enter new password'
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                ></input>

                <label htmlFor='confirm-password'>Confirm new passowrd</label>
                <input
                    id='confirm-password'
                    type='password'
                    placeholder='Re-enter new password'
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                ></input>

                <button className='btn' type='submit'>Reset Password</button>
            </form>
            </div>
        </div>
    );
}

export default ResetPassword;