import React from 'react'
import Link from 'next/link'

const Navbar = () => {
    return (
        <>
            <div className='bg-blue-200 text-black flex w-full h-25 items-center justify-between sticky top-0 z-50'>
                <h1 className=' text-xl font-bold ml-5 p-10 '>Skill Sphere</h1>
                <ul className='flex  p-5 mr-10 '>
                    <li className='ml-10 pt-5 hover:text-blue-900 text-xl mr-5'><Link href='/'>Home</Link></li>
                    <li className='ml-10 pt-5 hover:text-blue-900 text-xl mr-5'><Link href='/contact'>Contact</Link></li>
                    <li className='ml-10 pt-5 hover:text-blue-900 text-xl mr-5'><Link href='/about'>About</Link></li>
                    <li className='ml-10'><Link className='inline-block border-0 p-5 rounded-2xl bg-blue-700 text-white hover:text-black hover:bg-blue-400' href='/register'>Register</Link></li>
                    <li className='ml-10'><Link className='inline-block border-0 p-5 rounded-2xl bg-blue-700 text-white hover:text-black hover:bg-blue-400' href='/login'>Login</Link></li>
                </ul>

            </div>

        </>
    )
}

export default Navbar
