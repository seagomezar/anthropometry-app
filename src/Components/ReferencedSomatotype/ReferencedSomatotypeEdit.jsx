import React from "react";
import { Edit } from "react-admin";
import { ReferencedSomatotypeForm } from "./ReferencedSomatotypeForm";

export const ReferencedSomatotypeEdit = (props) => {
  return (
    <Edit
      actions={false}
      mutationMode="pessimistic"
      {...props}
      component="div"
      sx={{
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        '& .RaEdit-main, & .RaEdit-card': {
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
    </Edit>
  );
};
