package com.gmail.merikbest2015.dto.response.user;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserPrincipalResponse {
    private Long id;
    private String email;
    private String activationCode;
}