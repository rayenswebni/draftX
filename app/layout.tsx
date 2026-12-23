import "./globals.css";
import type { Metadata } from "next";
export const metadata:Metadata={title:"Auction Arena",description:"A character auction and team showdown party game"};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
