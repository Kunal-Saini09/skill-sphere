'use client'
import React, { useEffect } from 'react'
import Link from 'next/link'
import { signOut, useSession } from "next-auth/react";
import { getRedirectChatRoute } from '@/lib/chatRole';

const FreeNav = () => {
    const { data: session } = useSession();
    const chatHref = getRedirectChatRoute(session?.user?.role);

    // Store freelancer email in localStorage for deliverable uploads
    useEffect(() => {
        if (session?.user?.email && session?.user?.role === "student") {
            if (typeof window !== "undefined") {
                window.localStorage.setItem("freelancerEmail", session.user.email);
            }
        }
    }, [session?.user?.email, session?.user?.role]);

    return (
        <>
            <div className='bg-blue-200 text-black flex w-full h-25 items-center justify-between sticky top-0 z-50'>
                <h1 className=' text-xl font-bold ml-5 p-10 '>Skill Sphere</h1>
                <ul className='flex  p-5 mr-10 '>
                    <li className='ml-10 pt-5 hover:text-blue-900 text-xl mr-5'><Link href='/'>Home</Link></li>
                    <li className='ml-10 pt-5 hover:text-blue-900 text-xl mr-5'><Link href='/freelancer/complain'>Complain</Link></li>
                    <li className='ml-10 pt-5 hover:text-blue-900 text-xl mr-5'><Link href='/freelancer/profile'>Profile</Link></li>
                    <li className='ml-10 pt-5 hover:text-blue-900 text-xl mr-5'><Link href='/freelancer/projects'>Projects</Link></li>

                    <li className='ml-10'><Link className='inline-block border-0 p-5 rounded-2xl bg-blue-700 text-white hover:text-black hover:bg-blue-400' href={chatHref}>New chat</Link></li>
                    <li className='ml-10'><button className='inline-block border-0 p-5 rounded-2xl bg-blue-700 text-white hover:text-black hover:bg-blue-400' onClick={() => signOut({ callbackUrl: "/login" })}>Log out</button></li>

                </ul>

            </div>

        </>
    )
}

export default FreeNav

