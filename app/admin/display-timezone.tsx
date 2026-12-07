import {createContext,useContext,type ReactNode} from "react";
import {displayDate} from "./domain";
const TimezoneContext=createContext("Asia/Karachi");
export function StaffTimezoneProvider({timezone,children}:{timezone?:string;children:ReactNode}){return <TimezoneContext.Provider value={timezone||"Asia/Karachi"}>{children}</TimezoneContext.Provider>;}
export function useStaffTimezone(){return useContext(TimezoneContext);}
export function useStaffDate(){const timezone=useStaffTimezone();return (value?:string)=>displayDate(value,timezone);}
