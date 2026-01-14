package com.webRtc.communication.signalMessage;

import lombok.Data;

@Data
public class SignalMessageModel {
    private String type;    // join, offer, answer, candidate
    private String roomId;
    private String sender;
    private Object data;
}
