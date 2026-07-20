import React from 'react'
import Link from 'next/link'


const Hero = () => {
  return (
    <div>
      <div className='bg-white text-black min-h-screen w-full'>
        <div className='m-auto w-3xl p-7'>
          <h1 className='xl:text-3xl xl:italic m-auto w-fit text-blue-400'>Welcome to Skill Sphere </h1>
          <h1 className='xl:text-3xl xl:italic m-auto w-fit text-blue-400'>Sphere</h1>
          <h3 className='xl:text-2xl m-auto w-fit text-shadow-gray-500'>where talent meets opportunity</h3>

        </div>
        <p className='text-lg w-5xl m-auto mt-5 mb-5 text-gray-700'>SkillSphere is an intelligent freelance platform that helps clients find the right professionals and enables freelancers to showcase skills, discover projects, and grow their careers. With AI-powered matching, seamless collaboration, secure project management, and real-time communication, SkillSphere makes hiring and freelancing faster, smarter, and more efficient.</p>
        <div className='w-[95%] m-auto bg-blue-200 mt-10 p-10 rounded-4xl shadow-[0_20px_50px_rgba(0,0,0,0.25),inset_0_2px_2px_rgba(255,255,255,0.8)]
                     border border-white/60
                     transition-all duration-300
                     hover:-translate-y-1
                     hover:shadow-[0_30px_60px_rgba(0,0,0,0.3),inset_0_2px_2px_rgba(255,255,255,0.9)]'>
          <h1 className='text-2xl text-gray-800 m-auto w-fit'>Join Skill Sphere today!</h1>
          <p className='text-lg m-auto mt-10 w-fit'>Register or login as clients/freelancer</p>
          <div className='m-auto w-fit mt-3'>

            <Link className='inline-block p-5 m-5 rounded-2xl bg-blue-700 text-white hover:text-black hover:bg-blue-400 shadow-[0_20px_50px_rgba(0,0,0,0.25),inset_0_2px_2px_rgba(255,255,255,0.8)]
                    border border-white/60
                    transition-all duration-300
                    hover:-translate-y-1
                    hover:shadow-[0_30px_60px_rgba(0,0,0,0.3),inset_0_2px_2px_rgba(255,255,255,0.9)]' href='/register'>Register Now</Link>
            <Link className='inline-block p-5 m-5 rounded-2xl bg-blue-700 text-white hover:text-black hover:bg-blue-400 shadow-[0_20px_50px_rgba(0,0,0,0.25),inset_0_2px_2px_rgba(255,255,255,0.8)]
                     border border-white/60
                     transition-all duration-300
                     hover:-translate-y-1
                     hover:shadow-[0_30px_60px_rgba(0,0,0,0.3),inset_0_2px_2px_rgba(255,255,255,0.9)]' href='/login'>Login</Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Hero
