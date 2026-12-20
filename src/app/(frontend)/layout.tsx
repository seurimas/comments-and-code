import React from 'react'
import './styles.css'

export const metadata = {
  description: 'Writing with auditable AI-generated figures.',
  title: 'Comments and Code',
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props

  return (
    <html lang="en">
      <body>
        <main>{children}</main>
      </body>
    </html>
  )
}
