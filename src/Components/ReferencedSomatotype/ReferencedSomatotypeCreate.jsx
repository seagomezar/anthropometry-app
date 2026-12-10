import React from "react";
import { Create } from "react-admin";
import { ReferencedSomatotypeForm } from "./ReferencedSomatotypeForm";

export const ReferencedSomatotypeCreate = (props) => {
  return (
    <Create
      {...props}
      component="div"
      sx={{
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        '& .RaCreate-main, & .RaCreate-card': {
          boxShadow: 'none',
          backgroundColor: 'transparent',
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
        },
      }}
    >
      <ReferencedSomatotypeForm />
    </Create>
  );
};
